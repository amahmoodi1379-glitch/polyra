import {
  indexContent,
  type ConjC,
  type Content,
  type DialogueC,
  type ErrorfixC,
  type Gender,
  type PathLessonC,
  type PhonicsC,
  type PhonicsSound,
  type Pos,
  type QuestionC,
  type SentenceC,
  type Speak,
  type TargetC,
  type TextC,
  type TokenC,
  type UnitC,
  type WordC,
} from "@/engine/content";
import type { Lang } from "@/engine/text";
import { Prisma, type ContentStatus } from "@/generated/prisma/client";
import { spokenWord } from "@/lib/spoken";
import { languageCodes } from "@/server/content/languages";
import { db } from "@/server/db";
import { logError } from "@/server/errors";
import { appSetting } from "@/server/settings/read";
import { lastLocalChange } from "./content-changes";
import type { PathBody } from "@/server/content/kinds/path";
import { isStored, lessonSentences } from "@/server/content/kinds/path-body";

/**
 * The content a learner may see, in the engine's shape (PRD §4.1, §13.5): published and not
 * suspended, texts only of released levels; a tester or an admin also sees approved content, in every level (PRD §13.5,
 * «حساب آزمایش‌کننده»).
 *
 * Reading a whole language takes seconds and hundreds of megabytes on a small server (A1 to B1 French is about 28,000
 * sentences with 320,000 mapped words), so it is kept in memory and shared by every request (DECISIONS.md 3 Dec 2026).
 * A request never waits for it again once it is there: every `CHECK_MS` one request asks the database, with one small
 * query, for the content version (`content_version`, raised by database triggers on every committed content write) and
 * the newest sound file. A new version reads the language again in the background and swaps it in, at most every
 * `RELOAD_MIN_MS`, and not while the start-up content load is still writing (`LOADER_HOLD_MAX_MS`). New machine-voice files are not a new
 * version: they are put into the kept content in place, with a small query, at most every `AUDIO_EVERY_MS`
 * (DECISIONS.md 5 Dec 2026). Before that, every file the voice made counted as a change, and on the live server the
 * whole language was read again every three minutes for days.
 */

/** `review` is «بازبینی» in the panel: drafts too, every level, never cached (src/server/content/review/preview.ts). */
export type Audience = "public" | "tester" | "review";

/** How often a request may look for a change (one small query). */
const CHECK_MS = 15_000;
/** A change from outside this server's panel (the content loader) is read in at most this often. */
const RELOAD_MIN_MS = 3 * 60_000;
/** New sound files go into the kept content at most this often. */
const AUDIO_EVERY_MS = 60_000;
/**
 * Files a little older than the newest one seen are looked at again: a file whose save committed after a newer one
 * would otherwise be missed until the next read. Putting a file in twice changes nothing.
 */
const AUDIO_OVERLAP = 50;
/** After a change logged on this server, the version is looked at once its transaction has had this long to commit. */
const LOCAL_SETTLE_MS = 1_500;
/**
 * While the start-up content load is connected (its connections carry `LOADER_APP_NAME`), a new version waits: the load
 * writes for a long time, and reading every language again after each of its steps kept the live server busy for an
 * hour after a deploy (DECISIONS.md 5 Dec 2026). The content is read once when the load is done, or after this long.
 */
const LOADER_HOLD_MAX_MS = 60 * 60_000;
/** The database connection name of the start-up content load (scripts/content/load.ts). */
export const LOADER_APP_NAME = "polyra-content-load";
/** A read of the content that takes this long goes to «خطاها», with why it was read. */
const SLOW_READ_MS = 3_000;
/** Without the version (a database without the migration), the content is read again this often. */
const FALLBACK_MS = 5 * 60_000;

type Entry = {
  /** The first read; later reads are swapped into `ready` when done. */
  first: Promise<Content>;
  ready: Content | null;
  /** The content version when the content in `ready` started to be read; null when it could not be read. */
  stamp: string | null;
  /** The newest sound file the content in `ready` has had a look at. */
  audioMark: number;
  startedAt: number;
  checkedAt: number;
  audioAt: number;
  busy: boolean;
};
/**
 * Kept on `globalThis`: Next.js gives the pages, the API routes and the start-up hook their own copy of this module, and
 * each copy would otherwise read and keep the whole content again (three copies were measured on 3 Dec 2026).
 */
type Kept = {
  cache: Map<string, Entry>;
  queue: Promise<unknown>;
  tokens: Map<number, { hash: string; tokens: TokenC[] }>;
  words: Map<string, Promise<ReadonlySet<string>>>;
  reads: ContentRead[];
};
const shared = globalThis as unknown as { polyraContent?: Kept };
const state: Kept = (shared.polyraContent ??= { cache: new Map(), queue: Promise.resolve(), tokens: new Map(), words: new Map(), reads: [] as ContentRead[] });
// A copy kept from before this field existed (development reloads) gets it here.
(state as { reads?: ContentRead[] }).reads ??= [];

/** One read of a language's content: when, which and why (for the slow-server report, src/server/slow-queries.ts). */
export type ContentRead = { key: string; reason: string; startedAt: number; endedAt: number | null };
const READS_KEPT = 40;

/** Reads a language and remembers when and why, so a slow moment of the server can name it. */
async function readContent(key: string, reason: string, language: string, audience: Audience, modules: readonly string[]): Promise<Content> {
  const read: ContentRead = { key, reason, startedAt: Date.now(), endedAt: null };
  state.reads.push(read);
  if (state.reads.length > READS_KEPT) state.reads.splice(0, state.reads.length - READS_KEPT);
  try {
    return await loadContent(language, audience, modules);
  } finally {
    read.endedAt = Date.now();
    const ms = read.endedAt - read.startedAt;
    // One line in the server's log for each read, so the host's log shows when and why the app read its content.
    console.info(`[content] read ${key} in ${(ms / 1000).toFixed(1)} s (${reason})`);
    if (ms >= SLOW_READ_MS && reason !== "start") {
      void logError("slow content read", new Error(`The app took ${(ms / 1000).toFixed(1)} s to read the ${key.split(":")[0]} content again (${reason})`), {
        seed: `slow content read ${key}`,
      }).catch(() => undefined);
    }
  }
}

/** The reads of the content that overlapped this moment, for the slow-server report. */
export function contentReadsBetween(from: number, to: number): ContentRead[] {
  return state.reads.filter((read) => read.startedAt <= to && (read.endedAt ?? Date.now()) >= from);
}
const cache = state.cache;

/** One read at a time, so two copies of a language are never being built at once on a small server. */
function oneAtATime<T>(run: () => Promise<T>): Promise<T> {
  const next = state.queue.then(run, run);
  state.queue = next.catch(() => undefined);
  return next;
}

/**
 * `modules`: the separate modules (PRD §12.2) the learner's plan opens. Content of a separate module
 * is left out for everyone else (T104); a tester sees it all.
 */
export function learnerContent(language: string, audience: Audience, modules: readonly string[] = []): Promise<Content> {
  const key = `${language}:${audience}:${[...modules].sort().join(",")}`;
  const entry = cache.get(key);
  if (entry?.ready) {
    refresh(key, entry, language, audience, modules);
    return Promise.resolve(entry.ready);
  }
  if (entry) return entry.first;
  const startedAt = Date.now();
  const created: Entry = {
    first: Promise.resolve(null as unknown as Content),
    ready: null,
    stamp: null,
    audioMark: 0,
    startedAt,
    checkedAt: startedAt,
    audioAt: startedAt,
    busy: false,
  };
  created.first = oneAtATime(async () => {
    const stamps = await readStamps();
    const content = await readContent(key, "start", language, audience, modules);
    if (cache.get(key) === created) Object.assign(created, { ready: content, stamp: stamps?.version ?? null, audioMark: stamps?.audio ?? 0 });
    return content;
  });
  created.first.catch(() => {
    if (cache.get(key) === created) cache.delete(key);
  });
  cache.set(key, created);
  return created.first;
}

/**
 * Looks for a change now and then: a new content version reads the content again in the background, new sound files
 * are put into it in place.
 */
function refresh(key: string, entry: Entry, language: string, audience: Audience, modules: readonly string[]) {
  const now = Date.now();
  if (entry.busy) return;
  // A change logged on this server only means: look now. The version says whether the content really changed.
  const local = lastLocalChange();
  const localDue = local > entry.checkedAt && now - local >= LOCAL_SETTLE_MS;
  if (!localDue && now - entry.checkedAt < CHECK_MS) return;
  entry.checkedAt = now;
  entry.busy = true;
  void (async () => {
    try {
      const stamps = await readStamps();
      if (reloadDue({ stamp: entry.stamp, age: now - entry.startedAt, localDue }, stamps)) {
        const startedAt = Date.now();
        const reason = stamps === null ? "no content version" : `content changed, version ${entry.stamp} to ${stamps.version}`;
        const content = await oneAtATime(() => readContent(key, reason, language, audience, modules));
        if (cache.get(key) === entry) Object.assign(entry, { ready: content, stamp: stamps?.version ?? null, audioMark: stamps?.audio ?? 0, startedAt, audioAt: startedAt });
        return;
      }
      if (stamps && entry.ready && stamps.audio > entry.audioMark && now - entry.audioAt >= AUDIO_EVERY_MS) {
        const ready = entry.ready;
        await oneAtATime(() => patchAudio(ready, entry.audioMark - AUDIO_OVERLAP));
        if (cache.get(key) === entry && entry.ready === ready) Object.assign(entry, { audioMark: stamps.audio, audioAt: Date.now() });
      }
    } catch {
      // The content in hand stays; the next look tries again.
    } finally {
      entry.busy = false;
    }
  })();
}

/**
 * Whether kept content is read again: when the version moved and the start-up content load is not still writing (or
 * has written for over an hour), at most every `RELOAD_MIN_MS` unless this server just logged a change; without a
 * version (a database without the migration) every `FALLBACK_MS`.
 */
export function reloadDue(
  kept: { stamp: string | null; age: number; localDue: boolean },
  stamps: { version: string; loading: boolean } | null,
): boolean {
  if (stamps === null) return kept.age >= FALLBACK_MS;
  if (stamps.version === kept.stamp) return false;
  if (stamps.loading && kept.age < LOADER_HOLD_MAX_MS) return false;
  return kept.localDue || kept.age >= RELOAD_MIN_MS;
}

/** Forgets the cached content (tests, and the demo loaded or removed): the next request reads it afresh. */
export function forgetContent() {
  cache.clear();
  tokenMemo.clear();
}

/**
 * Reads the content of each language once, soon after the server starts, so the first learner does not wait
 * for it (src/instrumentation.ts). Errors are left to the first request.
 */
export async function warmContent() {
  for (const language of languageCodes) {
    for (const audience of ["tester", "public"] as const) {
      // One language that cannot be read yet never keeps the other from being ready.
      await learnerContent(language, audience).catch(() => undefined);
    }
  }
}

/**
 * The content version (raised by the database on every content row that changed, except new sound files; migrations
 * 20261205090000_content_version and 20261205130000_content_version_rows), the newest sound file, and whether the
 * start-up content load is connected; null when unreadable.
 */
async function readStamps(): Promise<{ version: string; audio: number; loading: boolean } | null> {
  try {
    const rows = await db.$queryRaw<{ version: string | null; audio: number; loading: boolean }[]>`
      SELECT (SELECT n::text FROM content_version WHERE id = 1) AS version, (SELECT coalesce(max(id), 0) FROM audio_asset)::int AS audio,
        EXISTS (SELECT 1 FROM pg_stat_activity WHERE application_name = ${LOADER_APP_NAME}) AS loading`;
    const row = rows[0];
    return row?.version ? { version: row.version, audio: Number(row.audio), loading: Boolean(row.loading) } : null;
  } catch {
    return null;
  }
}

/** Lets requests waiting on this process go first between the steps of a long read. */
const breathe = () => new Promise<void>((resolve) => setImmediate(resolve));

const MEANING_SPLIT = /[،,]/;

/** The language's open word list (`frequency_item`, loaded by the seed), lower case; read once per language. */
const wordLists = state.words;
function languageWords(language: string): Promise<ReadonlySet<string>> {
  let found = wordLists.get(language);
  if (!found) {
    found = db.frequencyItem
      .findMany({ where: { language }, select: { lemma: true } })
      .then((rows) => new Set(rows.map((row) => row.lemma.toLowerCase())) as ReadonlySet<string>);
    found.catch(() => wordLists.delete(language));
    wordLists.set(language, found);
  }
  return found;
}

/** The where-part that leaves out separate modules a learner's plan does not open (none for a tester). */
export async function moduleFilter(language: string, audience: Audience, modules: readonly string[]) {
  if (audience !== "public") return {};
  const hidden = (await db.module.findMany({ where: { language, separate: true }, select: { code: true } })).map((row) => row.code).filter((code) => !modules.includes(code));
  return hidden.length > 0 ? { OR: [{ module_code: null }, { module_code: { notIn: hidden } }] } : {};
}

/**
 * The mapped words of each sentence, kept between reads: a sentence whose stored words are unchanged (same hash of
 * its `sentence_word` rows) keeps its token list, so a read after a small change fetches only what changed, and the
 * learner's and the tester's content share one copy.
 */
const tokenMemo = state.tokens;

type TokenTuple = [TokenC["kind"], number | null, string, unknown, string | null];
const tokenList = (json: string): TokenC[] =>
  (JSON.parse(json) as TokenTuple[]).map(([kind, wordId, surface, spans, meaningCtx]) => ({
    kind,
    wordId,
    surface,
    spans: (Array.isArray(spans) ? spans : []) as [number, number][],
    meaningCtx,
  }));

/** The token lists of these sentences, from the memo when their rows are unchanged. */
async function sentenceTokens(ids: number[]): Promise<Map<number, TokenC[]>> {
  const out = new Map<number, TokenC[]>();
  if (ids.length === 0) return out;
  const agg = Prisma.sql`json_agg(json_build_array(w.kind, w.word_id, w.surface, w.spans, w.meaning_fa_ctx) ORDER BY w.position)::text`;
  let fetch = ids;
  if (ids.some((id) => tokenMemo.has(id))) {
    const hashes = await db.$queryRaw<{ id: number; hash: string }[]>`
      SELECT w.sentence_id AS id, md5(${agg}) AS hash FROM sentence_word w WHERE w.sentence_id = ANY(${ids}::int[]) GROUP BY w.sentence_id`;
    fetch = [];
    for (const row of hashes) {
      const kept = tokenMemo.get(row.id);
      if (kept && kept.hash === row.hash) out.set(row.id, kept.tokens);
      else fetch.push(row.id);
    }
  }
  if (fetch.length > 0) {
    const rows = await db.$queryRaw<{ id: number; hash: string; json: string }[]>`
      SELECT id, md5(json) AS hash, json FROM (
        SELECT w.sentence_id AS id, ${agg} AS json FROM sentence_word w WHERE w.sentence_id = ANY(${fetch}::int[]) GROUP BY w.sentence_id
      ) t`;
    for (const row of rows) {
      const tokens = tokenList(row.json);
      tokenMemo.set(row.id, { hash: row.hash, tokens });
      out.set(row.id, tokens);
    }
  }
  return out;
}

export async function loadContent(language: string, audience: Audience, modules: readonly string[] = []): Promise<Content> {
  const statuses: ContentStatus[] = audience === "review" ? ["draft", "needs_review", "approved", "published"] : audience === "tester" ? ["approved", "published"] : ["published"];
  const ofModules = await moduleFilter(language, audience, modules);
  const visible = { language, status: { in: statuses }, suspended: false, ...ofModules };
  const levels = await appSetting<string[]>(`levels.${language}`);
  const released = audience !== "public" ? levels : (await db.levelRelease.findMany({ where: { language }, select: { level: true } })).map((row) => row.level);

  // Only the columns the engine uses: the full rows of a language are several times larger. One after the other, not
  // all at once: a small database answers them no sooner together, and the requests of learners meanwhile still find a
  // free connection.
  const wordRows = await db.word.findMany({
    where: { ...visible, meaning_fa: { not: null } },
    select: {
      id: true,
      code: true,
      language: true,
      lemma: true,
      pos: true,
      gender: true,
      number: true,
      plural: true,
      register: true,
      concept_id: true,
      meaning_fa: true,
      level: true,
      intro_order: true,
      no_card: true,
      mastery: true,
      sense_of: true,
      parts: true,
      homophones: true,
      image: true,
      note_fa: true,
      family: true,
      collocations: true,
      audio_id: true,
      human_audio_id: true,
    },
  });
  const sentenceRows = await db.sentence.findMany({ where: visible, select: { id: true, text: true, translation_fa: true, level: true, tts_text: true, audio_id: true, human_audio_id: true } });
  const targetRows = await db.sentenceTarget.findMany({
    where: visible,
    select: { id: true, sentence_id: true, target_type: true, target_id: true, marked_text: true, blanks: true, accepted: true, distractors: true, hint: true, accepted_full: true },
  });
  const unitRows = await db.grammarUnit.findMany({ where: visible });
  const transformRows = await db.transformItem.findMany({ where: visible, select: { id: true, grammar_unit_id: true, instruction_fa: true, source_sentence: true, accepted_outputs: true } });
  const translateRows = await db.translateItem.findMany({ where: visible, select: { id: true, grammar_unit_id: true, prompt_fa: true, accepted_outputs: true } });
  const conjRows = await db.conjugationTable.findMany({ where: visible, select: { id: true, word_id: true, tense: true, unit_code: true, forms: true, accepted_variants: true, review_card: true } });
  const texts = await db.text.findMany({ where: { language, ...ofModules }, include: { questions: { where: { status: { in: statuses }, suspended: false }, orderBy: { order_no: "asc" } } } });
  const dialogues = await db.dialogue.findMany({ where: { language, ...ofModules }, select: { id: true, code: true, level: true, title_fa: true, situation_fa: true, turns: true, status: true, suspended: true } });
  const phonicsRows = await db.phonicsLesson.findMany({ where: visible });
  // The A1 path (PRD §8ج): for everyone when its release.json says live, for testers and the panel when it says testers.
  const pathRelease = await appSetting<{ testers: boolean; live: boolean; complete?: boolean }>(`path.release.${language}`);
  const pathOpen = pathRelease.live || (audience !== "public" && pathRelease.testers);
  const pathRows = pathOpen ? await db.pathLesson.findMany({ where: { language, status: { in: ["approved", "published"] }, suspended: false }, orderBy: { order_no: "asc" } }) : [];
  const pathImages = pathRows.length
    ? new Map((await db.contentImage.findMany({ where: { language, slot: { in: pathRows.map((row) => `path:${row.code}`) } } })).map((row) => [row.slot, row.file_path]))
    : new Map<string, string>();
  const errorfixRows = await db.errorfixItem.findMany({ where: visible });
  const tokensOf = await sentenceTokens(sentenceRows.map((row) => row.id));

  const phonicsFiles = phonicsRows.flatMap(phonicsFileEntries);
  const { assets, durations } = await soundFiles([...wordRows, ...sentenceRows, ...texts, ...phonicsFiles]);
  const fileOf = fileOfRow(assets);
  const lang = language as Lang;
  await breathe();

  const words = new Map<number, WordC>();
  for (const row of wordRows) {
    const speak: Speak = { text: spokenWord(row), lang, url: fileOf(row) };
    words.set(row.id, {
      id: row.id,
      code: row.code,
      lemma: row.lemma,
      pos: row.pos as Pos,
      gender: (row.gender as Gender | null) ?? null,
      number: row.number ?? null,
      plural: row.plural,
      register: row.register,
      conceptId: row.concept_id,
      meanings: (row.meaning_fa ?? "")
        .split(MEANING_SPLIT)
        .map((part) => part.trim())
        .filter(Boolean),
      level: row.level,
      introOrder: row.intro_order ?? Number.MAX_SAFE_INTEGER,
      noCard: row.no_card,
      mastery: row.mastery,
      senseOf: row.sense_of,
      parts: row.parts,
      homophones: row.homophones,
      image: row.image,
      noteFa: row.note_fa,
      family: row.family,
      collocations: Array.isArray(row.collocations) ? (row.collocations as { text: string; translation_fa: string }[]) : [],
      speak,
    });
  }

  // Sentences of texts and dialogues are not part of the vocabulary and grammar bank (PRD §5.7).
  const inText = new Set<number>(texts.flatMap((text) => text.sentence_ids));
  const notBank = new Set<number>(inText);
  // A dialogue's wrong answers are never given to say aloud (PRD §8b.2).
  const wrongChoice = new Set<number>();
  for (const dialogue of dialogues) {
    for (const turn of Array.isArray(dialogue.turns) ? (dialogue.turns as { sentence_id?: number; choices?: { sentence_id?: number }[]; correct?: number }[]) : []) {
      if (turn.sentence_id) notBank.add(turn.sentence_id);
      (turn.choices ?? []).forEach((choice, index) => {
        if (!choice.sentence_id) return;
        notBank.add(choice.sentence_id);
        if (index !== Number(turn.correct ?? 0)) wrongChoice.add(choice.sentence_id);
      });
    }
  }
  // A path lesson's scene lines, wrong choices, table rows and examples stay out of the bank; its practice sentences join it.
  const pathBank = new Set<number>();
  for (const row of pathRows) {
    const body = row.body as unknown as PathBody;
    for (const item of lessonSentences(body, isStored)) (item.bank ? pathBank : notBank).add(item.sentence_id);
    for (const line of body.scene?.lines ?? []) for (const wrong of line.wrong) wrongChoice.add(wrong.sentence_id);
  }
  for (const id of pathBank) notBank.delete(id);
  const sentences = new Map<number, SentenceC>();
  for (const row of sentenceRows) {
    const tokens = tokensOf.get(row.id) ?? [];
    // A sentence with a word the learner cannot see yet is left out (its candidates are unresolved).
    if (tokens.some((token) => token.kind === "word" && (token.wordId === null || !words.has(token.wordId)))) continue;
    sentences.set(row.id, {
      id: row.id,
      text: row.text,
      translationFa: row.translation_fa,
      level: row.level,
      speak: { text: row.tts_text ?? row.text, lang, url: fileOf(row) },
      tokens,
      bank: !notBank.has(row.id),
      ...(inText.has(row.id) ? { inText: true } : {}),
      ...(wrongChoice.has(row.id) ? { wrongChoice: true } : {}),
    });
  }
  await breathe();

  const units: UnitC[] = unitRows.map((row) => ({
    id: row.id,
    unitCode: row.unit_code,
    orderNo: row.order_no ?? Number.MAX_SAFE_INTEGER,
    titleFa: row.title_fa,
    level: row.level,
    lessonFa: row.lesson_fa ?? "",
    buildTable: Array.isArray(row.build_table) ? (row.build_table as string[][]) : null,
    exampleSentenceIds: row.example_sentence_ids.filter((id) => sentences.has(id)),
    ruleLineFa: row.rule_line_fa ?? "",
    commonMistakeFa: row.common_mistake_fa,
    canDoFa: row.can_do_fa,
    categorySets: Array.isArray(row.category_sets) ? (row.category_sets as { name: string; items: string[] }[]) : null,
  }));
  const unitIds = new Set(units.map((unit) => unit.id));

  const targets = new Map<number, TargetC>();
  for (const row of targetRows) {
    if (!sentences.has(row.sentence_id)) continue;
    const type = row.target_type === "word" ? "word" : "grammar";
    if (type === "word" ? !words.has(row.target_id) : !unitIds.has(row.target_id)) continue;
    targets.set(row.id, {
      id: row.id,
      sentenceId: row.sentence_id,
      type,
      targetId: row.target_id,
      markedText: row.marked_text,
      blanks: row.blanks === 2 ? 2 : 1,
      accepted: row.accepted as string[] | string[][],
      distractors: row.distractors as string[] | string[][],
      hint: row.hint,
      acceptedFull: Array.isArray(row.accepted_full) ? (row.accepted_full as string[]) : null,
    });
  }

  const conjugations: ConjC[] = conjRows
    .filter((row) => words.has(row.word_id))
    .map((row) => ({
      id: row.id,
      wordId: row.word_id,
      tense: row.tense,
      unitCode: row.unit_code,
      forms: row.forms as Record<string, string>,
      variants: (row.accepted_variants ?? {}) as Record<string, string[]>,
      reviewCard: row.review_card,
    }));

  const openLevels = levels.filter((level) => released.includes(level));
  const path = pathRows.map((row) => pathLessonOf(row, sentences, words, pathImages.get(`path:${row.code}`) ?? null));
  const realWords = await languageWords(language);
  return indexContent({
    language: lang,
    levels,
    openLevels,
    realWords,
    words,
    sentences,
    targets,
    units,
    transforms: transformRows
      .filter((row) => unitIds.has(row.grammar_unit_id))
      .map((row) => ({ id: row.id, unitId: row.grammar_unit_id, instructionFa: row.instruction_fa, source: row.source_sentence, outputs: row.accepted_outputs })),
    translates: translateRows
      .filter((row) => unitIds.has(row.grammar_unit_id))
      .map((row) => ({ id: row.id, unitId: row.grammar_unit_id, promptFa: row.prompt_fa, outputs: row.accepted_outputs })),
    conjugations,
    texts: texts
      .filter((row) => statuses.includes(row.status) && !row.suspended && openLevels.includes(row.level) && row.sentence_ids.every((id) => sentences.has(id)))
      .map((row) => textOf(row, { sentences, words, assets, durations })),
    phonics: phonicsRows.map((row) => phonicsOf(row, lang, fileOf)),
    path,
    pathComplete: pathRelease.complete === true,
    dialogues: dialogues
      .filter((row) => statuses.includes(row.status) && !row.suspended && openLevels.includes(row.level))
      .flatMap((row): DialogueC[] => {
        const turns = (Array.isArray(row.turns) ? row.turns : []) as { sentence_id?: number; speaker?: string | null; choices?: { sentence_id?: number }[]; correct?: number; why_fa?: string }[];
        const ids = turns.flatMap((turn) => [turn.sentence_id, ...(turn.choices ?? []).map((choice) => choice.sentence_id)]);
        // Every line and choice must be visible, or the dialogue waits.
        if (turns.length === 0 || ids.some((id) => typeof id !== "number" || !sentences.has(id))) return [];
        return [
          {
            id: row.id,
            code: row.code,
            level: row.level,
            titleFa: row.title_fa,
            situationFa: row.situation_fa,
            turns: turns.map((turn) => ({
              sentenceId: turn.sentence_id!,
              speaker: turn.speaker ?? null,
              choices: (turn.choices ?? []).map((choice) => choice.sentence_id!),
              correct: Number(turn.correct ?? 0),
              whyFa: turn.why_fa ?? "",
            })),
          },
        ];
      }),
    errorfixes: errorfixRows
      .filter((row) => openLevels.includes(row.level))
      .flatMap((row): ErrorfixC[] => {
        const tokens = (Array.isArray(row.tokens) ? row.tokens : []) as { kind?: string; word_id?: number | null }[];
        const wordIds = tokens.filter((token) => token.kind === "word").map((token) => token.word_id);
        // A word the learner cannot see yet leaves the text out, like a sentence (its candidates are unresolved).
        if (wordIds.some((id) => typeof id !== "number" || !words.has(id))) return [];
        const errors = (Array.isArray(row.errors) ? row.errors : []) as { why_fa?: string }[];
        return [{ id: row.id, level: row.level, markedText: row.marked_text, translationFa: row.translation_fa, unitCodes: row.unit_codes, whyFa: errors.map((error) => error.why_fa ?? ""), wordIds: wordIds as number[] }];
      }),
  });
}

type FileIds = { audio_id: number | null; human_audio_id: number | null };
type SoundFiles = { assets: Map<number, string>; durations: Map<number, number | null> };

/** The sound files these rows point at, never a stale one (PRD §13.8): each file's address and length. */
async function soundFiles(rows: FileIds[]): Promise<SoundFiles> {
  const ids = [...new Set(rows.flatMap((row) => [row.audio_id, row.human_audio_id]).filter((id): id is number => id !== null))];
  const found =
    ids.length === 0
      ? []
      : await db.$queryRaw<{ id: number; url: string; duration_ms: number | null }[]>`
          SELECT id, url, duration_ms FROM audio_asset WHERE NOT stale AND id = ANY(${ids}::int[])`;
  return { assets: new Map(found.map((row) => [row.id, row.url])), durations: new Map(found.map((row) => [row.id, row.duration_ms])) };
}

/** The file learners hear: the teacher's recording first, never a stale one (PRD §13.8). */
const fileOfRow =
  (assets: Map<number, string>) =>
  (row: FileIds): string | null =>
    (row.human_audio_id !== null && assets.get(row.human_audio_id)) || (row.audio_id !== null && assets.get(row.audio_id)) || null;

type TextAudioRow = FileIds & { sentence_ids: number[]; sentence_offsets_ms: number[]; human_sentence_offsets_ms: number[] };

/**
 * A text's sound (PRD §7.2): the teacher's recording first with its own sentence starts, never a stale file; null
 * without one, and the device voice reads it (DECISIONS.md).
 */
function textAudio(row: TextAudioRow, assets: Map<number, string>, durations: Map<number, number | null>): TextC["audio"] {
  const human = row.human_audio_id !== null && assets.has(row.human_audio_id) ? row.human_audio_id : null;
  const file = human ?? (row.audio_id !== null && assets.has(row.audio_id) ? row.audio_id : null);
  const offsets = human !== null ? row.human_sentence_offsets_ms : row.sentence_offsets_ms;
  const durationMs = file !== null ? durations.get(file) : null;
  return file !== null && durationMs
    ? { url: assets.get(file)!, offsetsMs: offsets.length === row.sentence_ids.length ? offsets : [], durationSec: durationMs / 1000 }
    : null;
}

/**
 * Puts the sound files made since `since` into content already in memory, in place: words, sentences, texts and
 * phonics items get their new file without the language being read again (DECISIONS.md 5 Dec 2026). The rows are found
 * by their file ids, which only grow; a file put in twice changes nothing.
 */
export async function patchAudio(content: Content, since: number): Promise<number> {
  const language = content.language;
  const words = await db.$queryRaw<(FileIds & { id: number })[]>`
    SELECT id, audio_id, human_audio_id FROM word WHERE language = ${language} AND (audio_id > ${since} OR human_audio_id > ${since})`;
  const sentences = await db.$queryRaw<(FileIds & { id: number })[]>`
    SELECT id, audio_id, human_audio_id FROM sentence WHERE language = ${language} AND (audio_id > ${since} OR human_audio_id > ${since})`;
  const texts = await db.$queryRaw<(TextAudioRow & { id: number })[]>`
    SELECT id, audio_id, human_audio_id, sentence_ids, sentence_offsets_ms, human_sentence_offsets_ms FROM "text"
    WHERE language = ${language} AND (audio_id > ${since} OR human_audio_id > ${since})`;
  const lessonIds = content.phonics.map((lesson) => lesson.id);
  const lessons = (lessonIds.length === 0 ? [] : await db.phonicsLesson.findMany({ where: { id: { in: lessonIds } } })).filter((row) =>
    phonicsFileEntries(row).some((entry) => (entry.audio_id ?? 0) > since || (entry.human_audio_id ?? 0) > since),
  );
  if (words.length + sentences.length + texts.length + lessons.length === 0) return 0;

  const { assets, durations } = await soundFiles([...words, ...sentences, ...texts, ...lessons.flatMap(phonicsFileEntries)]);
  const fileOf = fileOfRow(assets);
  let changed = 0;
  for (const row of words) {
    const word = content.words.get(row.id);
    if (!word) continue;
    word.speak.url = fileOf(row);
    changed++;
  }
  for (const row of sentences) {
    const sentence = content.sentences.get(row.id);
    if (!sentence) continue;
    sentence.speak.url = fileOf(row);
    changed++;
  }
  const textById = new Map(content.texts.map((text) => [text.id, text]));
  for (const row of texts) {
    const text = textById.get(row.id);
    if (!text) continue;
    text.audio = textAudio(row, assets, durations);
    changed++;
  }
  const lessonById = new Map(content.phonics.map((lesson) => [lesson.id, lesson]));
  for (const row of lessons) {
    const lesson = lessonById.get(row.id);
    if (!lesson) continue;
    // The same object keeps its place in the content; only its sounds' files change.
    Object.assign(lesson, phonicsOf(row, content.language, fileOf));
    changed++;
  }
  return changed;
}

/** One stored item of a phonics lesson's lists: its fields and its two recordings (PRD §8.1, §13.8). */
type PhonicsEntry = Record<string, unknown> & { audio_id: number | null; human_audio_id: number | null };
const fileIds = (entry: Record<string, unknown>, prefix: string) => ({
  audio_id: typeof entry[`${prefix}audio_id`] === "number" ? (entry[`${prefix}audio_id`] as number) : null,
  human_audio_id: typeof entry[`${prefix}human_audio_id`] === "number" ? (entry[`${prefix}human_audio_id`] as number) : null,
});
const entries = (value: unknown): PhonicsEntry[] =>
  (Array.isArray(value) ? (value as Record<string, unknown>[]) : []).map((entry) => ({ ...entry, ...fileIds(entry, "") }));
/** One side of a minimal pair as an entry of its own: `a` or `b` with its meaning and recordings. */
const side = (pair: Record<string, unknown>, which: "a" | "b"): PhonicsEntry => ({ text: pair[which], meaning_fa: pair[`${which}_fa`], ...fileIds(pair, `${which}_`) });
/** Every item of a phonics lesson that can have a sound file. */
const phonicsFileEntries = (row: { example_words: unknown; liaison_sentences: unknown; minimal_pairs: unknown }): PhonicsEntry[] => [
  ...entries(row.example_words),
  ...entries(row.liaison_sentences),
  ...entries(row.minimal_pairs).flatMap((pair) => [side(pair, "a"), side(pair, "b")]),
];

/** A phonics lesson in the engine's shape (PRD §8.1): every sound with the teacher's recording first, else the device voice. */
function phonicsOf(
  row: Awaited<ReturnType<typeof db.phonicsLesson.findMany>>[number],
  lang: Lang,
  fileOf: (row: { audio_id: number | null; human_audio_id: number | null }) => string | null,
): PhonicsC {
  const sound = (entry: PhonicsEntry): PhonicsSound => {
    const text = String(entry.text ?? "");
    return { text, meaningFa: typeof entry.meaning_fa === "string" ? entry.meaning_fa : null, speak: { text, lang, url: fileOf(entry) } };
  };
  const strings = (value: unknown) => (Array.isArray(value) ? value.map(String) : []);
  return {
    id: row.id,
    orderNo: row.order_no ?? Number.MAX_SAFE_INTEGER,
    kind: row.kind,
    label: row.sound_label,
    graphemes: row.graphemes,
    tipFa: row.tip_fa,
    words: entries(row.example_words).map((entry) => ({ ...sound(entry), wrong: strings(entry.wrong_spellings) })),
    pairs: (Array.isArray(row.minimal_pairs) ? (row.minimal_pairs as Record<string, unknown>[]) : []).map((pair) => ({ a: sound(side(pair, "a")), b: sound(side(pair, "b")) })),
    sentences: entries(row.liaison_sentences).map((entry) => ({ ...sound(entry), liaisonAfter: strings(entry.liaison_after_word_index).map(Number) })),
  };
}

type TextRow = Awaited<ReturnType<typeof db.text.findMany<{ include: { questions: true } }>>>[number];

/**
 * A text in the engine's shape (PRD §7.2): the teacher's recording first with its own sentence starts,
 * never a stale file; without one the device voice reads it (DECISIONS.md). Its questions by track
 * and set, in order.
 */
function textOf(
  row: TextRow,
  known: { sentences: Map<number, SentenceC>; words: Map<number, WordC>; assets: Map<number, string>; durations: Map<number, number | null> },
): TextC {
  const questions: TextC["questions"] = { listening: { A: [], B: [] }, reading: { A: [], B: [] } };
  for (const question of row.questions) {
    const parsed = questionOf(question);
    if (parsed) questions[question.track][question.set].push(parsed);
  }
  const tokens = row.sentence_ids.flatMap((id) => known.sentences.get(id)?.tokens ?? []);
  return {
    id: row.id,
    code: row.code,
    level: row.level,
    band: row.band,
    kind: row.kind,
    title: row.title,
    sentenceIds: row.sentence_ids,
    speakers: Array.isArray(row.speakers) ? (row.speakers as (string | null)[]) : null,
    audio: textAudio(row, known.assets, known.durations),
    wordCount: row.word_count ?? tokens.filter((token) => token.kind === "word").length,
    keyWordIds: row.key_word_ids.filter((id) => known.words.has(id)),
    placementOk: row.placement_ok,
    difficulty: row.difficulty_score ?? 0,
    orderOverride: row.order_override,
    questions,
  };
}

/** A stored question (its payload is the import's fields without `type`, PRD §14.3) in the engine's shape; null when it does not read. */
function questionOf(row: TextRow["questions"][number]): QuestionC | null {
  const p = (row.payload ?? {}) as Record<string, unknown>;
  const base = { id: row.id, prompt: typeof p.prompt === "string" ? p.prompt : "", promptFa: typeof p.prompt_fa === "string" ? p.prompt_fa : null, explanationFa: row.explanation_fa };
  const strings = (value: unknown) => (Array.isArray(value) ? value.map(String) : []);
  const ints = (value: unknown) => (Array.isArray(value) ? value.map(Number) : []);
  switch (row.type) {
    case "mcq":
      return { ...base, type: "mcq", options: strings(p.options), correct: Number(p.correct) };
    case "tf":
      return { ...base, type: "tf", correct: p.correct === true };
    case "order":
      return { ...base, type: "order", items: strings(p.items), correctOrder: ints(p.correct_order) };
    case "match":
      return { ...base, type: "match", left: strings(p.left), right: strings(p.right), pairs: (Array.isArray(p.pairs) ? p.pairs : []).map((pair) => ints(pair) as [number, number]) };
    case "cloze":
      return { ...base, type: "cloze", textWithGaps: String(p.text_with_gaps ?? ""), bank: strings(p.bank), answers: strings(p.answers) };
    case "find":
      return { ...base, type: "find", correctSentence: Number(p.correct_sentence) };
    case "ctx":
      return { ...base, type: "ctx", word: String(p.word ?? ""), options: strings(p.options), correct: Number(p.correct) };
    case "num":
      return { ...base, type: "num", answer: String(p.answer ?? ""), accepted: strings(p.accepted) };
    case "dict":
      return { ...base, type: "dict", sentence: Number(p.sentence) };
    default:
      return null;
  }
}

/**
 * A lesson's small words; a lesson stored before 6 Dec 2026 holds the bare sentence, without its example and note (the next
 * content load writes the new form onto it).
 */
function smallWords(list: unknown, sentences: Map<number, SentenceC>): PathLessonC["teaches"] {
  if (!Array.isArray(list)) return [];
  return list.flatMap((item: { sentence_id?: number; s?: { sentence_id: number }; example?: { sentence_id: number }; note_fa?: string }) => {
    const id = item.s?.sentence_id ?? item.sentence_id;
    if (typeof id !== "number" || !sentences.has(id)) return [];
    const example = item.example?.sentence_id;
    return [{ id, exampleId: typeof example === "number" && sentences.has(example) ? example : null, noteFa: item.note_fa ?? null }];
  });
}

/** A stored path lesson as the engine reads it (PRD §8ج); a sentence the learner cannot see yet is left out. */
function pathLessonOf(
  row: { id: number; code: string; unit_no: number; lesson_no: number; title_fa: string; body: unknown },
  sentences: Map<number, SentenceC>,
  words: Map<number, WordC>,
  image: string | null,
): PathLessonC {
  const body = row.body as PathBody;
  const ids = (list: { sentence_id: number }[] | undefined) => (list ?? []).map((item) => item.sentence_id).filter((id) => sentences.has(id));
  const scene = body.scene;
  return {
    id: row.id,
    code: row.code,
    unit: { no: body.unit.no, titleFa: body.unit.title_fa, canDoFa: body.unit.can_do_fa },
    no: row.lesson_no,
    titleFa: row.title_fa,
    canDoFa: body.can_do_fa,
    known: ids(body.known),
    scene: scene
      ? {
          fa: scene.fa,
          image,
          lines: scene.lines
            .filter((line) => sentences.has(line.s.sentence_id))
            .map((line) => ({ speaker: line.speaker, speakerFa: body.people[line.speaker] ?? line.speaker, sentenceId: line.s.sentence_id, wrong: ids(line.wrong), whyFa: line.why_fa })),
        }
      : null,
    role: body.role,
    chunks: body.chunks
      .filter((chunk) => words.has(chunk.word_id) && sentences.has(chunk.say.sentence_id))
      .map((chunk) => ({ wordId: chunk.word_id, sayId: chunk.say.sentence_id, useFa: chunk.use_fa ?? null, tipFa: chunk.tip_fa })),
    teaches: smallWords(body.teaches, sentences),
    pattern: body.pattern
      ? {
          titleFa: body.pattern.title_fa,
          askFa: body.pattern.ask_fa,
          see: ids(body.pattern.see),
          notesFa: body.pattern.notes_fa,
          rows: body.pattern.rows.filter((item) => sentences.has(item.s.sentence_id)).map((item) => ({ cells: item.cells, mark: item.mark ?? item.cells.length - 1, sentenceId: item.s.sentence_id })),
        }
      : null,
    practice: ids(body.practice),
    forms: body.forms,
  };
}
