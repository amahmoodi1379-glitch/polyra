import {
  indexContent,
  type ConjC,
  type Content,
  type DialogueC,
  type ErrorfixC,
  type Gender,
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
import { appSetting } from "@/server/settings/read";
import { lastLocalChange } from "./content-changes";

/**
 * The content a learner may see, in the engine's shape (PRD §4.1, §13.5): published and not
 * suspended, texts only of released levels; a tester or an admin also sees approved content, in every level (PRD §13.5,
 * «حساب آزمایش‌کننده»).
 *
 * Reading a whole language takes seconds and hundreds of megabytes on a small server (A1 to B1 French is about 28,000
 * sentences with 230,000 mapped words), so it is kept in memory and shared by every request (DECISIONS.md 3 Dec 2026).
 * A request never waits for it again once it is there: every `CHECK_MS` one request asks the database, with one small
 * query, whether any content table was written, and if so the content is read again in the background and swapped in.
 * A change made in the panel of this server is picked up within seconds; a change from the content loader or the
 * machine voice, which write thousands of rows over hours, at most every `RELOAD_MIN_MS`.
 */

/** `review` is «بازبینی» in the panel: drafts too, every level, never cached (src/server/content/review/preview.ts). */
export type Audience = "public" | "tester" | "review";

/** How often a request may look for a change (one query on the database's own write counters). */
const CHECK_MS = 15_000;
/** A change from outside the panel (the content loader, the machine voice) is read in at most this often. */
const RELOAD_MIN_MS = 3 * 60_000;
/** A panel change is read in once its transaction has had this long to commit. */
const LOCAL_SETTLE_MS = 1_500;
/** Without the write counters (a database that hides them), the content is read again this often. */
const FALLBACK_MS = 5 * 60_000;

type Entry = {
  /** The first read; later reads are swapped into `ready` when done. */
  first: Promise<Content>;
  ready: Content | null;
  /** The write counters when the content in `ready` started to be read; null when they could not be read. */
  stamp: string | null;
  startedAt: number;
  checkedAt: number;
  busy: boolean;
};
/**
 * Kept on `globalThis`: Next.js gives the pages, the API routes and the start-up hook their own copy of this module, and
 * each copy would otherwise read and keep the whole content again (three copies were measured on 3 Dec 2026).
 */
const shared = globalThis as unknown as {
  polyraContent?: {
    cache: Map<string, Entry>;
    queue: Promise<unknown>;
    tokens: Map<number, { hash: string; tokens: TokenC[] }>;
    words: Map<string, Promise<ReadonlySet<string>>>;
  };
};
const state = (shared.polyraContent ??= { cache: new Map(), queue: Promise.resolve(), tokens: new Map(), words: new Map() });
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
  const created: Entry = { first: Promise.resolve(null as unknown as Content), ready: null, stamp: null, startedAt, checkedAt: startedAt, busy: false };
  created.first = oneAtATime(async () => {
    const stamp = await writeStamp();
    const content = await loadContent(language, audience, modules);
    if (cache.get(key) === created) Object.assign(created, { ready: content, stamp });
    return content;
  });
  created.first.catch(() => {
    if (cache.get(key) === created) cache.delete(key);
  });
  cache.set(key, created);
  return created.first;
}

/** Looks for a change now and then, and reads the content again in the background when there is one. */
function refresh(key: string, entry: Entry, language: string, audience: Audience, modules: readonly string[]) {
  const now = Date.now();
  if (entry.busy) return;
  const local = lastLocalChange();
  const localDue = local > entry.startedAt && now - local >= LOCAL_SETTLE_MS;
  if (!localDue && now - entry.checkedAt < CHECK_MS) return;
  entry.checkedAt = now;
  entry.busy = true;
  void (async () => {
    try {
      const stamp = await writeStamp();
      const due = localDue || (stamp === null ? now - entry.startedAt >= FALLBACK_MS : stamp !== entry.stamp && now - entry.startedAt >= RELOAD_MIN_MS);
      if (!due) return;
      const startedAt = Date.now();
      const content = await oneAtATime(() => loadContent(language, audience, modules));
      if (cache.get(key) === entry) Object.assign(entry, { ready: content, stamp, startedAt });
    } catch {
      // The content in hand stays; the next look tries again.
    } finally {
      entry.busy = false;
    }
  })();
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
      try {
        await learnerContent(language, audience);
      } catch {
        return;
      }
    }
  }
}

/** Tables whose rows make up the learner's content; a write to any of them changes the stamp. */
const CONTENT_TABLES = [
  "word",
  "sentence",
  "sentence_word",
  "sentence_target",
  "grammar_unit",
  "transform_item",
  "translate_item",
  "conjugation_table",
  "text",
  "question",
  "dialogue",
  "phonics_lesson",
  "errorfix_item",
  "audio_asset",
  "level_release",
  "module",
  "app_setting",
];

/** The database's own count of rows written to the content tables since it started (any process, any write); null when unreadable. */
async function writeStamp(): Promise<string | null> {
  try {
    const rows = await db.$queryRaw<{ n: string | null }[]>`
      SELECT sum(n_tup_ins + n_tup_upd + n_tup_del)::text AS n FROM pg_stat_user_tables
      WHERE schemaname = current_schema() AND relname = ANY(${CONTENT_TABLES}::text[])`;
    return rows[0]?.n ?? null;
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

  // Only the columns the engine uses: the full rows of a language are several times larger.
  const [wordRows, sentenceRows, targetRows, unitRows, transformRows, translateRows, conjRows, texts, dialogues, phonicsRows] = await Promise.all([
    db.word.findMany({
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
    }),
    db.sentence.findMany({ where: visible, select: { id: true, text: true, translation_fa: true, level: true, tts_text: true, audio_id: true, human_audio_id: true } }),
    db.sentenceTarget.findMany({
      where: visible,
      select: { id: true, sentence_id: true, target_type: true, target_id: true, marked_text: true, blanks: true, accepted: true, distractors: true, hint: true, accepted_full: true },
    }),
    db.grammarUnit.findMany({ where: visible }),
    db.transformItem.findMany({ where: visible, select: { id: true, grammar_unit_id: true, instruction_fa: true, source_sentence: true, accepted_outputs: true } }),
    db.translateItem.findMany({ where: visible, select: { id: true, grammar_unit_id: true, prompt_fa: true, accepted_outputs: true } }),
    db.conjugationTable.findMany({ where: visible, select: { id: true, word_id: true, tense: true, unit_code: true, forms: true, accepted_variants: true, review_card: true } }),
    db.text.findMany({ where: { language, ...ofModules }, include: { questions: { where: { status: { in: statuses }, suspended: false }, orderBy: { order_no: "asc" } } } }),
    db.dialogue.findMany({ where: { language, ...ofModules }, select: { id: true, code: true, level: true, title_fa: true, situation_fa: true, turns: true, status: true, suspended: true } }),
    db.phonicsLesson.findMany({ where: visible }),
  ]);
  const errorfixRows = await db.errorfixItem.findMany({ where: visible });
  const tokensOf = await sentenceTokens(sentenceRows.map((row) => row.id));

  const phonicsFiles = phonicsRows.flatMap((row) => [...entries(row.example_words), ...entries(row.liaison_sentences), ...entries(row.minimal_pairs).flatMap((pair) => [side(pair, "a"), side(pair, "b")])]);
  const assetIds = [...new Set([...wordRows, ...sentenceRows, ...texts, ...phonicsFiles].flatMap((row) => [row.audio_id, row.human_audio_id]).filter((id): id is number => id !== null))];
  const assetRows =
    assetIds.length === 0
      ? []
      : await db.$queryRaw<{ id: number; url: string; duration_ms: number | null }[]>`
          SELECT id, url, duration_ms FROM audio_asset WHERE NOT stale AND id = ANY(${assetIds}::int[])`;
  const assets = new Map(assetRows.map((row) => [row.id, row.url]));
  const durations = new Map(assetRows.map((row) => [row.id, row.duration_ms]));
  /** The file learners hear: the teacher's recording first, never a stale one (PRD §13.8). */
  const fileOf = (row: { audio_id: number | null; human_audio_id: number | null }) =>
    (row.human_audio_id !== null && assets.get(row.human_audio_id)) || (row.audio_id !== null && assets.get(row.audio_id)) || null;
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
  const human = row.human_audio_id !== null && known.assets.has(row.human_audio_id) ? row.human_audio_id : null;
  const file = human ?? (row.audio_id !== null && known.assets.has(row.audio_id) ? row.audio_id : null);
  const offsets = human !== null ? row.human_sentence_offsets_ms : row.sentence_offsets_ms;
  const durationMs = file !== null ? known.durations.get(file) : null;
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
    audio:
      file !== null && durationMs
        ? { url: known.assets.get(file)!, offsetsMs: offsets.length === row.sentence_ids.length ? offsets : [], durationSec: durationMs / 1000 }
        : null,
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
