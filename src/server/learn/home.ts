import { hasCard, levelIndex, type Content } from "@/engine/content";
import { drillCounts, drillGate } from "@/engine/drill";
import { grammarLevel, grammarProgress, indexItems, overallLevel, vocabProgress } from "@/engine/levels";
import { openEntries } from "@/engine/notebook";
import { phonicsProgress } from "@/engine/phonics";
import { seeded } from "@/engine/random";
import { activeCards, isDue, noteCard } from "@/engine/session/build";
import { introducedCardWords } from "@/engine/session/newmaterial";
import type { PlanHighlights } from "@/engine/session/highlights";
import { makeEnv } from "@/engine/session/views";
import { num } from "@/engine/settings";
import { pathInfo } from "@/engine/session/lesson-path";
import type { LearnerSnapshot, SkillName } from "@/engine/state";
import type { Track } from "@/engine/content";
import { dueTexts, indexTextStates, nextAttempt, stageDone, textLevelUp, textProgress, textWaiting, trackStarted, type TextEnv } from "@/engine/texts";
import { catchUp, doneToday, streakAliveUntil } from "@/engine/streak";
import { addDays } from "@/engine/time";
import type { LanguageCode } from "@/server/content/languages";
import { db } from "@/server/db";
import { canPractice } from "./access";
import { asDate, dateOnly } from "./learner";
import { openSession, previewSession, type Learner, type Preview } from "./session";
import { examTiles } from "./exam";
import { myWritings, writingCard } from "./writing";
import { formatDateFa, formatDayFa } from "@/lib/format";

/**
 * What the home screen of a language shows (PRD §3.2): the overall level, the streak, the start
 * button's line, the quick button, the four skills and the small links.
 */

export type SkillTile = {
  skill: SkillName;
  level: string;
  progress: number;
  /** Why it is grey (PRD §10.3): words still needed, or no sentence or text the learner can follow yet. */
  lock: { kind: "words"; need: number; left: number } | { kind: "more" } | null;
  station: number;
  stations: number;
  introduced: number;
  stable: number;
  due: number;
  /** «یک متن منتظر توست» (PRD §10.4): what the skill's own session brings first. */
  text: "resume" | "due" | "new" | null;
  /**
   * Texts of the track: started (a first round) and with every attempt done (PRD §7.4). `wordsFor`: the
   * track is ready for the next level, which waits for the vocabulary to reach it (DECISIONS.md).
   */
  texts: { started: number; finished: number; wordsFor: string | null } | null;
  /**
   * «پرش از این سطح» (PRD §3.3, §11.6): `ready` the button, `running` an exam half-way, `wait` the date of
   * the next try, `soon` the next level not published yet; null when there is nothing to show.
   */
  exam: { kind: "ready" | "running"; next: string } | { kind: "wait"; next: string; until: string } | { kind: "soon" } | null;
};

export type HomeData = {
  language: LanguageCode;
  overall: string;
  streak: { count: number; today: boolean; freezes: number };
  /** `resumeText`: «ادامه متن» on the start line (PRD §3.2). */
  start: { minutes: number; reviews: number; newItems: number; empty: boolean; resume: boolean; resumeText: boolean; highlights: PlanHighlights | null };
  quick: boolean;
  /** «تمرین بیشتر روی کلمه‌های امروز», offered when the day is done (PRD §10.8). */
  extra: boolean;
  plan: PlanLine;
  locked: boolean;
  skills: SkillTile[];
  /** «الفبا و تلفظ» (PRD §3.2): «درس ۳ از ۱۴», while the language has phonics lessons. */
  links: { notebook: number; words: number; lessons: number; texts: number; writings: number; phonics: { index: number; total: number; done: boolean } | null };
  /** The language's line for a level not published yet (PRD §3.3, `language.coming_soon_fa`), also under «شروع» once the path is done (§3.13). */
  comingSoon: string | null;
  /** The path finished (PRD §3.13): the maintenance mode. */
  pathDone: boolean;
  /** «تمرین نوشتن این هفته» (PRD §8b.6): the card while this week's task waits. */
  writing: { min: number; max: number } | null;
  /**
   * The A1 path's strip under the jelly (PRD §8ج.6), for a learner who follows it: the unit of the next lesson, the lessons done
   * in it and the next one's number; `soon` once every lesson is done and more are still to come.
   */
  path: { unitNo: number; unitTitle: string; lessons: number; done: number; next: number | null; soon: boolean } | null;
  /**
   * The lock page's summary (PRD §3.8), while the language is locked: words and units learned, reviews
   * waiting, and the last day the streak lives (today: «تا پایان امشب»). A zero hides its line.
   */
  lockSummary: { words: number; units: number; reviews: number; streak: { count: number; until: string; today: boolean } | null } | null;
};

/** The quiet button at the top (PRD §3.8). Payment comes in a later phase, so it only reports. */
export type PlanLine = { kind: "tester" } | { kind: "trialNotStarted" } | { kind: "trial"; hours: number } | { kind: "subscription"; days: number } | { kind: "none" };

async function planLine(user: Learner, enrollment: { language: string; trial_started_at: Date | null; trial_ends_at: Date | null }, now: Date): Promise<PlanLine> {
  if (user.is_admin || user.is_tester) return { kind: "tester" };
  const subscription = await db.subscription.findFirst({
    where: { user_id: user.id, language: enrollment.language, ends_at: { gt: now } },
    orderBy: { ends_at: "desc" },
    select: { ends_at: true },
  });
  if (subscription) return { kind: "subscription", days: Math.ceil((subscription.ends_at.getTime() - now.getTime()) / 86_400_000) };
  if (!enrollment.trial_started_at) return { kind: "trialNotStarted" };
  if (enrollment.trial_ends_at && now < enrollment.trial_ends_at) return { kind: "trial", hours: Math.ceil((enrollment.trial_ends_at.getTime() - now.getTime()) / 3_600_000) };
  return { kind: "none" };
}

/** The A1 path's strip (PRD §8ج.6), or null for a learner who does not follow it. */
function pathStrip(content: Content, learner: LearnerSnapshot): HomeData["path"] {
  const info = pathInfo(content, learner);
  if (!info) return null;
  const next = info.left[0] ?? null;
  const unitNo = next?.unit.no ?? info.lessons.at(-1)!.unit.no;
  const inUnit = info.lessons.filter((lesson) => lesson.unit.no === unitNo);
  return {
    unitNo,
    unitTitle: inUnit[0].unit.titleFa,
    lessons: inUnit.length,
    done: inUnit.filter((lesson) => info.done.has(lesson.id)).length,
    next: next?.no ?? null,
    soon: !next,
  };
}

/** `given`: the preview already built for this page (null: none), so it is not built again. */
export async function homeData(user: Learner, language: LanguageCode, now = new Date(), given?: Preview): Promise<HomeData | null> {
  const enrollment = await db.enrollment.findUnique({ where: { user_id_language: { user_id: user.id, language } } });
  if (!enrollment) return null;
  const preview = given !== undefined ? given : await previewSession(user, language, now);
  if (!preview) return null;
  const { learner, ctx } = preview;
  const { content, settings, today } = ctx;
  const items = indexItems(learner.items);

  // The streak as it stands today: missed days already covered or broken, nothing written (PRD §3.9).
  const days = await db.dailyCounter.findMany({
    where: { user_id: user.id, language, date_tehran: { gte: asDate(addDays(today, -60)) } },
    select: { date_tehran: true, active_sec: true },
  });
  const active = new Map(days.map((day) => [dateOnly(day.date_tehran)!, day.active_sec]));
  const streak = catchUp(learner.enrollment, today, (date) => active.get(date) ?? 0, settings).state;

  const vocabSkill = learner.skills.find((skill) => skill.skill === "vocab")!;
  const vocab = vocabProgress(content, items, vocabSkill, settings);
  const live = activeCards(content);
  const dueOf = (type: string) => learner.items.filter((item) => item.itemType === type && isDue(item, now, today) && live(item)).length;
  const fromStart = levelIndex(content, vocabSkill.knownBelow) <= 0;
  const introduced = introducedCardWords(content, learner.items);
  const gate = num(settings, "gate.grammar_words");
  const grammarOpen = !fromStart || introduced >= gate;
  const gLevel = grammarLevel(content, items, learner.skills.find((skill) => skill.skill === "grammar")?.knownBelow ?? null);
  const grammar = grammarProgress(content, items, gLevel, settings);
  // Sentence listening (PRD §7.6): open after its word gate while a suitable sentence makes an exercise.
  const drillWait = drillGate(fromStart, introduced, settings);
  const env = makeEnv(content, learner, settings, seeded("home", user.id));
  const drills = drillCounts(env, learner.drills, now);
  const listening = learner.skills.find((skill) => skill.skill === "listening")!;
  const reading = learner.skills.find((skill) => skill.skill === "reading")!;

  // Texts (PRD §7.5, §9.6, §10.3): a track opens with its first allowed text and stays open once started.
  const tenv: TextEnv = { content, settings, now, known: env.known, states: indexTextStates(learner.texts), levelOf: (track) => (track === "listening" ? listening : reading).level };
  const textTile = (track: Track) => {
    const level = tenv.levelOf(track);
    const bar = textProgress(content, tenv.states, track, level, settings);
    const waiting = textWaiting(tenv, track, learner.today.newTextSec[track]);
    const due = dueTexts(tenv, [track]).length;
    const mine = learner.texts.filter((state) => state.track === track && state.scores.length > 0);
    const finished = mine.filter((state) => {
      const text = content.texts.find((item) => item.id === state.textId);
      return !!text && nextAttempt(text, state) === null;
    }).length;
    const ready = textLevelUp(content, tenv.states, track, level, settings, now, content.levels[content.levels.length - 1]);
    const wordsFor = ready && levelIndex(content, ready) > levelIndex(content, vocabSkill.level) ? ready : null;
    return { bar, waiting, due, texts: { started: mine.length, finished, wordsFor }, open: trackStarted(tenv.states, track) || waiting !== null };
  };
  const heard = textTile("listening");
  const read = textTile("reading");
  const listeningOpen = drills.playable || heard.open;

  const skills: SkillTile[] = [
    {
      skill: "vocab",
      level: vocab.level,
      progress: vocab.progress,
      lock: null,
      station: vocab.station,
      stations: vocab.stations,
      introduced: vocab.introduced,
      stable: vocab.stable,
      due: dueOf("word"),
      text: null,
      texts: null,
      exam: null,
    },
    {
      skill: "grammar",
      level: gLevel,
      progress: grammarOpen ? grammar.progress : 0,
      lock: grammarOpen ? null : { kind: "words", need: gate, left: gate - introduced },
      station: grammar.station,
      stations: grammar.stations,
      introduced: grammar.opened,
      stable: grammar.stable,
      due: dueOf("grammar_unit") + dueOf("conjugation"),
      text: null,
      texts: null,
      exam: null,
    },
    {
      skill: "listening",
      level: listening.level,
      // The bar counts texts (PRD §9.6); sentence listening alone leaves it empty.
      progress: heard.bar.progress,
      lock: listeningOpen ? null : drillWait ? { kind: "words", ...drillWait } : { kind: "more" },
      station: 0,
      stations: 0,
      introduced: drills.heard,
      stable: drills.done,
      // Sentences have no due date (PRD §7.6); texts bring theirs.
      due: heard.due,
      text: heard.waiting,
      texts: heard.texts,
      exam: null,
    },
    {
      skill: "reading",
      level: reading.level,
      progress: read.bar.progress,
      lock: read.open ? null : { kind: "more" },
      station: 0,
      stations: 0,
      introduced: 0,
      stable: 0,
      due: read.due,
      text: read.waiting,
      texts: read.texts,
      exam: null,
    },
  ];
  // «پرش از این سطح» (PRD §11.6), on an open skill.
  const exams = await examTiles(user, language, ctx);
  for (const tile of skills) {
    const { offer, running } = exams[tile.skill];
    if (tile.lock) continue;
    if (running) tile.exam = { kind: "running", next: running.next };
    else if (offer.kind === "ready") tile.exam = { kind: "ready", next: offer.next };
    else if (offer.kind === "wait") tile.exam = { kind: "wait", next: offer.next, until: formatDateFa(new Date(`${offer.until}T12:00:00+03:30`)) };
    else if (offer.kind === "soon") tile.exam = { kind: "soon" };
  }
  const languageRow = await db.language.findUnique({ where: { code: language }, select: { coming_soon_fa: true } });

  const locked = !(await canPractice(db, user, enrollment, now));
  let lockSummary: HomeData["lockSummary"] = null;
  if (locked) {
    const below = levelIndex(content, vocabSkill.knownBelow);
    const met = new Set(learner.items.filter((item) => item.itemType === "word").map((item) => item.itemId));
    let words = 0;
    for (const word of content.words.values()) if (hasCard(word) && (met.has(word.id) || levelIndex(content, word.level) < below)) words++;
    const until = streakAliveUntil(learner.enrollment, today, (date) => active.get(date) ?? 0, settings);
    lockSummary = {
      words,
      units: learner.items.filter((item) => item.itemType === "grammar_unit").length,
      reviews: dueOf("word") + dueOf("grammar_unit") + dueOf("conjugation"),
      streak: until ? { count: streak.streakCount, until: formatDayFa(new Date(`${until}T12:00:00+03:30`)), today: until === today } : null,
    };
  }

  const open = await openSession(user.id, language);
  const [writing, writings] = await Promise.all([writingCard(user, language, now), myWritings(user, language)]);
  return {
    language,
    overall: overallLevel(content, { vocab: vocab.level, grammar: grammarOpen ? gLevel : null, listening: heard.open ? listening.level : null, reading: read.open ? reading.level : null }),
    streak: { count: streak.streakCount, today: doneToday(streak, today), freezes: streak.freezeCount },
    start: { minutes: preview.minutes, reviews: preview.reviews, newItems: preview.newItems, empty: preview.empty, resume: !!open && open.scope === "mixed", resumeText: preview.resumeText, highlights: preview.highlights },
    quick: preview.quick,
    extra: preview.extra,
    plan: await planLine(user, enrollment, now),
    locked,
    skills,
    links: {
      notebook: openEntries(learner.notebook, now).filter((note) => {
        const card = noteCard(content, note);
        return !!card && live(card);
      }).length,
      words: learner.items.filter((item) => item.itemType === "word" && content.words.get(item.itemId) && hasCard(content.words.get(item.itemId)!)).length,
      lessons: learner.items.filter((item) => item.itemType === "grammar_unit").length,
      texts: content.texts.filter((text) => learner.texts.some((state) => state.textId === text.id && stageDone(state))).length,
      writings: writings.length,
      phonics: content.phonics.length > 0 ? phonicsProgress(content, learner.phonics) : null,
    },
    comingSoon: languageRow?.coming_soon_fa?.trim() || null,
    pathDone: !!enrollment.path_done_at,
    writing: writing.state === "open" ? { min: writing.task.minWords, max: writing.task.maxWords } : null,
    path: pathStrip(content, learner),
    lockSummary,
  };
}
