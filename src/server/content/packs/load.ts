import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { ImportBatch, Prisma, PromptKind } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { logError } from "@/server/errors";
import { contentChanged } from "@/server/learn/content-changes";
import { appSetting } from "@/server/settings/read";
import { answerRecords } from "../batches";
import { demoStatus, removeDemo } from "../demo";
import { conjugation } from "../kinds/conjugation";
import { dialogues } from "../kinds/dialogues";
import { errorfix } from "../kinds/errorfix";
import { grammar } from "../kinds/grammar";
import { pathLessons } from "../kinds/path";
import { pathSentenceIds } from "../kinds/path-body";
import { phonics, type PlannedLesson } from "../kinds/phonics";
import { sentenceHash, setAsideTargets, tidy } from "../kinds/sentence-store";
import { sentences } from "../kinds/sentences";
import { texts } from "../kinds/texts";
import type { ContentKind, Tx } from "../kinds/types";
import { unitList } from "../kinds/unit-list";
import { words } from "../kinds/words";
import { writing } from "../kinds/writing";
import type { LanguageCode } from "../languages";
import { logChange } from "../library/log";
import { librarySlugs, type LibrarySlug } from "../library/slugs";
import { dropUnusedSentences, moveItem, type StatusRow } from "../library/status";
import { correctedText } from "../production-rules";
import { fold } from "@/engine/tokens";
import { describeProblem } from "../problems";
import { publishReady } from "../publish/run";
import { packCodeFiles } from "./code-files";
import { refreshDifficulty } from "../text-difficulty";
import { mergeRound, type RoundResult } from "../report";
import { buildPack, hashOf, type Pack, type PackLevel } from "./build";
import { readPathRelease } from "./path";
import { applyRelease, readRelease, type ReleaseResult } from "./release";
import type { SentenceRecord } from "./sentences";

/**
 * Loads the content packs into the database at server start (owner, 18 Nov 2026: Claude writes the content and it is
 * published straight away). Every item goes through the panel's own importer, so it passes the same checks as any other
 * content. Since 3 Dec 2026 the files are the content (the panel changes none): `content_pack_item` remembers what each
 * item was loaded as, so at the next start a new item comes in, a changed one is written onto what is there (the
 * importers' sync, `ImportMode`), and one the files no longer have is retired (`setAsideMissing`); learners keep their
 * progress on what stays. Rows of this run are approved and then published when their publish conditions hold. Which
 * levels are open and whether the language is shown come from `content/<language>/release.json` (`release.ts`).
 */

export const PACK_VERSION = "pack-1";
const PACK_MODEL = "Claude (content packs)";
const LOCK = 8_224_017; // pg_advisory_xact_lock key: one loader at a time
const SENTENCE_BATCH = 200;
/**
 * How much one transaction takes on (DECISIONS.md 3 Dec 2026). A whole level in one transaction ran past its hour on
 * a busy server and was rolled back every time, so a level is loaded in parts and each part is kept when it is done.
 */
const PART = { grammar: 6, tables: 1000, sentences: 1000, texts: 30, dialogues: 10, path: 8 } as const;
const PART_TIMEOUT = 30 * 60_000;

export type LevelReport = { level: string; added: Record<string, number>; updated: Record<string, number>; rejected: string[]; skipped: string[] };
export type LanguageReport = {
  language: LanguageCode;
  packErrors: number;
  levels: LevelReport[];
  published: number;
  blocked: number;
  /** What kept items of this load from being published: one line each, the first ones. */
  held: string[];
  demoRemoved: boolean;
  /** Items loaded before that the files no longer have, now retired (`setAsideMissing`): one line each. */
  retired: string[];
  /** Why the items missing from the files were not retired (too many at once: something is likely broken). */
  missing?: string;
  /** True when the pack was not built again (nothing changed); the release file is applied all the same. */
  unchanged?: boolean;
  /** Why the load of this language stopped; what was loaded before it stays (the next start goes on from there). */
  failed?: string;
  release?: ReleaseResult;
  releaseErrors?: string[];
};

/** What each item was loaded as: `kind|key` → the hash of its record (`hashOf`). */
type Ledger = Map<string, string>;
/** What the whole pack knows that one level's steps need: the names, and which sentences are one stored sentence. */
type PackIndex = { names: string[]; sentences: Map<string, SentenceGroup> };
/**
 * The records of the whole pack that are one stored sentence (the same text after tidying, PRD §14.9), in level order.
 * They load together at the last of their levels, so each one's targets stay and none sets the other's aside.
 */
type SentenceGroup = { last: string; records: SentenceRecord[] };
/** One transaction of a level's load: what it imports is approved and remembered in the ledger with it. */
type Run = {
  tx: Tx;
  language: LanguageCode;
  adminId: number | null;
  batches: number[];
  report: LevelReport;
  ledger: Ledger;
  loaded: { kind: string; key: string; hash: string; known: boolean }[];
  pack: PackIndex;
};
/** Kept between the transactions of a level: the items already tried, so one the importer rejects is not tried again. */
type Tried = Set<string>;
/** One step of a level's load, in its own transaction; true while it has another part to do. */
type Step = (run: Run, level: PackLevel, tried: Tried) => Promise<boolean | void>;

const ledgerKey = (kind: string, key: string) => `${kind}|${key}`;
const hashes = new WeakMap<object, string>();
/** `hashOf`, once per record of this build. */
const hashFor = (value: object) => hashes.get(value) ?? (hashes.set(value, hashOf(value)), hashes.get(value)!);
/**
 * Not loaded yet, or its record is not the one loaded (owner 3 Dec 2026: content lives in the code, so a fix in the files
 * reaches the app). Either way the item goes through its importer, which writes a changed one onto what is there.
 */
const due = (run: Run, kind: string, key: string, value: object) => run.ledger.get(ledgerKey(kind, key)) !== hashFor(value);
/** Remembers what an item was loaded as; true when it is new to the ledger. */
function remember(run: Run, kind: string, key: string, value: object) {
  const known = run.ledger.has(ledgerKey(kind, key));
  run.loaded.push({ kind, key, hash: hashFor(value), known });
  run.ledger.set(ledgerKey(kind, key), hashFor(value));
  return !known;
}
/** Counts what a step remembered: new items as added, the others as updated (their files changed). */
function tally(report: LevelReport, kind: string, isNew: boolean[]) {
  count(report, kind, isNew.filter(Boolean).length);
  const updated = isNew.filter((item) => !item).length;
  if (updated > 0) report.updated[kind] = (report.updated[kind] ?? 0) + updated;
}

/**
 * The next part of a list: at most `size` of the items not tried yet in this load that are `ready`; they count as
 * tried from now on. `waiting` (items not ready) is given with the last part only, so it is reported once.
 */
function nextPart<T>(tried: Tried, kind: string, items: T[], key: (item: T) => string, size: number, ready: (item: T) => boolean = () => true) {
  const left = items.filter((item) => !tried.has(ledgerKey(kind, key(item))));
  const usable = left.filter(ready);
  const part = usable.slice(0, size);
  for (const item of part) tried.add(ledgerKey(kind, key(item)));
  const more = usable.length > size;
  return { part, more, waiting: more ? 0 : left.length - usable.length };
}

async function newBatch(run: Run, kind: PromptKind, params: Record<string, unknown>): Promise<ImportBatch> {
  const batch = await run.tx.importBatch.create({
    data: {
      language: run.language,
      prompt_kind: kind,
      prompt_version: PACK_VERSION,
      model_name: PACK_MODEL,
      prompt_text: "بسته محتوای Claude (بدون پرامپت)",
      params: { ...params, summary: [] } as Prisma.InputJsonValue,
      created_by: run.adminId,
    },
  });
  run.batches.push(batch.id);
  return batch;
}

/**
 * One answer through its importer, as a sync (`ImportMode`): what the files say is written onto an item already there,
 * whatever its status. What it rejects is reported, never thrown.
 */
async function importAnswer(run: Run, kind: ContentKind, batch: ImportBatch, answer: Record<string, unknown>): Promise<RoundResult> {
  const content = answerRecords(kind, answer);
  if (!content) throw new Error(`Pack answer for ${kind.kind} has none of its keys`);
  const round = await kind.importRecords(run.tx, batch, content.records, content.parts, run.adminId, { sync: true });
  for (const item of round.rejected)
    run.report.rejected.push(`${kind.kind} ${item.label}: ${item.problems.map((problem) => describeProblem(problem, "chatbot")).join("; ")}`);
  const candidates = round.candidates > 0 ? await settleNames(run, batch.id) : 0;
  if (candidates > 0) run.report.rejected.push(`${kind.kind}: ${candidates} unknown words (candidates)`);
  if (round.suspects > 0) run.report.rejected.push(`${kind.kind}: ${round.suspects} doubtful word mappings (suspects)`);
  await run.tx.importBatch.update({
    where: { id: batch.id },
    data: { state: "reviewed", raw_output: JSON.stringify(answer), report: { ...mergeRound(null, round, []), accepted: [], rejected: [] } as unknown as Prisma.InputJsonValue },
  });
  return round;
}

const accepted = (round: RoundResult) => new Set(round.accepted.map((item) => item.record));
const count = (report: LevelReport, kind: string, n: number) => (n > 0 ? (report.added[kind] = (report.added[kind] ?? 0) + n) : 0);

/** Codes of the words in the database now (a word a teacher deleted is gone; its sentences wait). */
async function wordCodes(tx: Tx, language: string) {
  return new Set((await tx.word.findMany({ where: { language, status: { not: "retired" } }, select: { code: true } })).map((row) => row.code));
}
const tokenCodes = (tokens: { code: string | null }[]) => tokens.map((token) => token.code).filter((code): code is string => code !== null);
async function unitIds(tx: Tx, language: string, codes: string[]) {
  return new Map((await tx.grammarUnit.findMany({ where: { language, unit_code: { in: codes } }, select: { id: true, unit_code: true } })).map((row) => [row.unit_code, row.id]));
}

/**
 * Grammar units first: words and tables point at them. When one is new or changed, the level's whole list goes in, so
 * each unit keeps its place in the order of the files.
 */
async function unitStep(run: Run, level: PackLevel) {
  const changed = level.units.filter((unit) => due(run, "unit", unit.listItem.unit_code, unit.listItem));
  if (changed.length === 0) return;
  const answer = { units: level.units.map((unit) => unit.listItem), issues: [] };
  const round = await importAnswer(run, unitList, await newBatch(run, "P_U", { level: level.level }), answer);
  const ok = accepted(round);
  tally(
    run.report,
    "units",
    changed.filter((unit) => ok.has(unit.listItem)).map((unit) => remember(run, "unit", unit.listItem.unit_code, unit.listItem)),
  );
}

/** A level's new and changed words in one batch: a phrase and a colloquial word are checked against the other words of their batch. */
async function wordStep(run: Run, level: PackLevel) {
  const waiting = level.words.filter((item) => due(run, "word", item.word.code, item.word));
  if (waiting.length === 0) return;
  const round = await importAnswer(run, words, await newBatch(run, "P_W", { level: level.level, word_ids: [] }), { words: waiting.map((item) => item.word) });
  const ok = accepted(round);
  tally(
    run.report,
    "words",
    waiting.filter((item) => ok.has(item.word)).map((item) => remember(run, "word", item.word.code, item.word)),
  );
}

/** The forms a word owns (`exceptions`). */
async function formsStep(run: Run, level: PackLevel) {
  const { tx, language } = run;
  const exceptions = level.exceptions.filter((item) => due(run, "exception", `${item.code}|${item.surface}`, item));
  if (exceptions.length === 0) return;
  const ids = new Map((await tx.word.findMany({ where: { language, code: { in: exceptions.map((item) => item.code) } }, select: { id: true, code: true } })).map((row) => [row.code, row.id]));
  for (const item of exceptions) {
    const wordId = ids.get(item.code);
    if (!wordId) continue;
    await tx.formException.upsert({ where: { word_id_surface: { word_id: wordId, surface: item.surface } }, create: { word_id: wordId, surface: item.surface }, update: {} });
    // A mapping stored as doubtful before its form was confirmed is settled with it, as «حل کردن» would.
    await tx.sentenceWord.updateMany({ where: { word_id: wordId, suspect: true, surface: { equals: item.surface, mode: "insensitive" } }, data: { suspect: false } });
    remember(run, "exception", `${item.code}|${item.surface}`, item);
  }
}

/**
 * Lessons of the units, with their targets, transforms and short translations: only for a unit that is still there and
 * whose sentences use words that are. A unit whose file changed comes in whole again: the importer writes what changed
 * and sets aside what the file no longer has. It is remembered only when nothing of it was refused, so a refused part is
 * tried again at the next start.
 */
async function grammarStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const waiting = level.units.filter((unit) => due(run, "grammar", unit.listItem.unit_code, unit.answer));
  const { part, more } = nextPart(tried, "grammar", waiting, (unit) => unit.listItem.unit_code, PART.grammar);
  if (part.length === 0) return false;
  const codes = await wordCodes(tx, language);
  const unitRows = await unitIds(tx, language, part.map((unit) => unit.listItem.unit_code));
  for (const unit of part) {
    const code = unit.listItem.unit_code;
    const unitId = unitRows.get(code);
    if (!unitId) {
      run.report.skipped.push(`grammar ${code}: the unit is not in the database`);
      continue;
    }
    type Tokens = { tokens: { code: string | null }[] };
    const answer = unit.answer as { unit: { example_sentences: Tokens[] }; targets: { sentence: Tokens }[]; translations: Tokens[] };
    const used = [...answer.unit.example_sentences, ...answer.targets.map((item) => item.sentence), ...answer.translations].flatMap((item) => tokenCodes(item.tokens));
    const missing = used.filter((item) => !codes.has(item));
    if (missing.length > 0) {
      run.report.skipped.push(`grammar ${code}: uses words not in the database (${[...new Set(missing)].join(", ")})`);
      continue;
    }
    const isNew = !run.ledger.has(ledgerKey("grammar", code));
    const round = await importAnswer(run, grammar, await newBatch(run, "P_G", { level: level.level, unit_id: unitId, unit_code: code }), unit.answer);
    if (round.rejected.length === 0 && round.accepted.some((item) => item.part === "unit")) remember(run, "grammar", code, unit.answer);
    if (isNew) count(run.report, "grammar targets", round.accepted.filter((item) => item.part === "targets").length);
    else if (round.rejected.length === 0) tally(run.report, "grammar units", [false]);
  }
  return more;
}

const tableRecord = (table: PackLevel["tables"][number]) => ({
  verb: table.verb.word.code,
  tense: table.tense,
  unit_code: table.unit_code,
  forms: table.forms,
  accepted_variants: table.accepted_variants,
  review_card: table.review_card,
});

async function tableStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const waiting = level.tables.map(tableRecord).filter((record) => due(run, "table", `${record.verb}|${record.tense}`, record));
  if (waiting.length === 0) return false;
  const codes = await wordCodes(tx, language);
  const unitsThere = new Set((await tx.grammarUnit.findMany({ where: { language }, select: { unit_code: true } })).map((row) => row.unit_code));
  const ready = waiting.filter((record) => codes.has(record.verb) && unitsThere.has(record.unit_code));
  const { part: records, more } = nextPart(tried, "table", ready, (record) => `${record.verb}|${record.tense}`, PART.tables);
  if (records.length === 0) return false;
  const round = await importAnswer(run, conjugation, await newBatch(run, "P_X", { level: level.level }), { tables: records });
  const ok = accepted(round);
  tally(
    run.report,
    "tables",
    records.filter((record) => ok.has(record)).map((record) => remember(run, "table", `${record.verb}|${record.tense}`, record)),
  );
  return more;
}

/** The records of the pack that are one stored sentence (`SentenceGroup`), by the sentence's text_hash. */
function sentenceGroups(pack: Pack) {
  const groups = new Map<string, SentenceGroup>();
  for (const level of pack.levels) {
    for (const record of level.sentences) {
      const hash = sentenceHash(record.text);
      const group = groups.get(hash) ?? { last: level.level, records: [] };
      group.last = level.level;
      group.records.push(record);
      groups.set(hash, group);
    }
  }
  return groups;
}
/** What a sentence's records are loaded as: the record, or the list of a group's records. */
const groupValue = (group: SentenceGroup): object => (group.records.length === 1 ? group.records[0] : group.records);

async function sentenceStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const groups = [...new Set(level.sentences.map((record) => run.pack.sentences.get(sentenceHash(record.text))!))].filter(
    (group) => group.last === level.level,
  );
  const unloaded = groups.filter((group) => group.records.some((record) => due(run, "sentence", record.text, groupValue(group))));
  if (unloaded.length === 0) return false;
  const codes = await wordCodes(tx, language);
  const ready = (group: SentenceGroup) =>
    group.records.every((record) => [...tokenCodes(record.tokens), ...record.targets.map((target) => target.target)].every((code) => codes.has(code)));
  const { part, more, waiting } = nextPart(tried, "sentence", unloaded, (group) => group.records[0].text, PART.sentences, ready);
  if (waiting > 0) run.report.skipped.push(`${waiting} sentences use words not in the database`);
  // A group goes in one answer, so its records' targets are all named there (`sentences` sets aside the others).
  const chunks: SentenceGroup[][] = [];
  for (const group of part) {
    const last = chunks.at(-1);
    if (last && last.reduce((sum, item) => sum + item.records.length, 0) < SENTENCE_BATCH) last.push(group);
    else chunks.push([group]);
  }
  for (const chunk of chunks) {
    const records = chunk.flatMap((group) => group.records);
    const targets = new Set(records.flatMap((sentence) => sentence.targets.map((target) => target.target)));
    const wordIds = (await tx.word.findMany({ where: { language, code: { in: [...targets] } }, select: { id: true } })).map((row) => row.id);
    const round = await importAnswer(run, sentences, await newBatch(run, "P_S", { level: level.level, word_ids: wordIds }), { sentences: records, issues: [] });
    const ok = accepted(round);
    const done = chunk.filter((group) => group.records.every((record) => ok.has(record)));
    tally(
      run.report,
      "sentences",
      done.map((group) => group.records.map((record) => remember(run, "sentence", record.text, groupValue(group))).some(Boolean)),
    );
  }
  return more;
}

/** Texts after the sentences: theirs use the words above. One batch per band (A2 has two): a batch's length and kinds are its band's. */
async function textStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const unloaded = level.texts.filter((text) => due(run, "text", text.code, text.answer));
  if (unloaded.length === 0) return false;
  const codes = await wordCodes(tx, language);
  const { part, more, waiting } = nextPart(tried, "text", unloaded, (text) => text.code, PART.texts, (text) => text.codes.every((code) => codes.has(code)));
  if (waiting > 0) run.report.skipped.push(`${waiting} texts use words not in the database`);
  for (const band of [...new Set(part.map((text) => text.band))]) {
    const inBand = part.filter((text) => text.band === band);
    const length = (await appSetting<Record<string, [number, number]>>("prompt.text_bands"))[String(band)] ?? [30, 60];
    const specs = inBand.map((text) => ({ code: text.code, level: level.level, band: text.band, kind: text.kind, topic: "", placement_ok: text.placement_ok }));
    const round = await importAnswer(run, texts, await newBatch(run, "P_T", { level: level.level, band, length, words: null, texts: specs }), { texts: inBand.map((text) => text.answer), issues: [] });
    const ok = accepted(round);
    tally(
      run.report,
      "texts",
      inBand.filter((text) => ok.has(text.answer)).map((text) => remember(run, "text", text.code, text.answer)),
    );
  }
  return more;
}

/** Situational dialogues, one per batch (P-D): their lines and choices are sentences of the words above. */
async function dialogueStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const unloaded = level.dialogues.filter((dialogue) => due(run, "dialogue", dialogue.code, dialogue.answer));
  if (unloaded.length === 0) return false;
  const codes = await wordCodes(tx, language);
  const { part, more, waiting } = nextPart(tried, "dialogue", unloaded, (dialogue) => dialogue.code, PART.dialogues, (dialogue) => dialogue.codes.every((code) => codes.has(code)));
  if (waiting > 0) run.report.skipped.push(`${waiting} dialogues use words not in the database`);
  for (const dialogue of part) {
    const round = await importAnswer(
      run,
      dialogues,
      await newBatch(run, "P_D", { level: level.level, code: dialogue.code, situation: dialogue.situation }),
      dialogue.answer,
    );
    if (round.accepted.length > 0 && round.rejected.length === 0) tally(run.report, "dialogues", [remember(run, "dialogue", dialogue.code, dialogue.answer)]);
  }
  return more;
}

/** Find the mistake (P-E) and guided writing (P-WR), B1 and B2: an item waits for its words and units. */
async function errorfixAndWriting(run: Run, level: PackLevel) {
  const { tx, language } = run;
  const waitingErrorfix = level.errorfix.filter((item) => due(run, "errorfix", item.key, item.record));
  const waitingWriting = level.writing.filter((task) => due(run, "writing", task.key, task.record));
  if (waitingErrorfix.length === 0 && waitingWriting.length === 0) return;
  const codes = await wordCodes(tx, language);
  const unitCodes = new Set((await tx.grammarUnit.findMany({ where: { language }, select: { unit_code: true } })).map((row) => row.unit_code));
  const readyErrorfix = waitingErrorfix.filter((item) => item.codes.every((code) => codes.has(code)) && (item.record.unit_codes as string[]).every((code) => unitCodes.has(code)));
  if (readyErrorfix.length < waitingErrorfix.length) run.report.skipped.push(`${waitingErrorfix.length - readyErrorfix.length} find-the-mistake items use words or units not in the database`);
  if (readyErrorfix.length > 0) {
    const round = await importAnswer(run, errorfix, await newBatch(run, "P_E", { level: level.level, count: readyErrorfix.length }), { items: readyErrorfix.map((item) => item.record), issues: [] });
    const ok = accepted(round);
    tally(
      run.report,
      "find the mistake",
      readyErrorfix.filter((item) => ok.has(item.record)).map((item) => remember(run, "errorfix", item.key, item.record)),
    );
  }
  const readyWriting = waitingWriting.filter((task) => task.codes.every((code) => codes.has(code)));
  if (readyWriting.length < waitingWriting.length) run.report.skipped.push(`${waitingWriting.length - readyWriting.length} writing tasks use words not in the database`);
  if (readyWriting.length > 0) {
    const round = await importAnswer(run, writing, await newBatch(run, "P_WR", { level: level.level, count: readyWriting.length }), { tasks: readyWriting.map((task) => task.record), issues: [] });
    const ok = accepted(round);
    tally(
      run.report,
      "writing tasks",
      readyWriting.filter((task) => ok.has(task.record)).map((task) => remember(run, "writing", task.key, task.record)),
    );
  }
}

/** Phonics lessons: the teacher's list (`phonics.lessons.<language>`) names them and gives their place. */
async function phonicsStep(run: Run, level: PackLevel) {
  const lessons = level.phonics.filter((lesson) => due(run, "phonics", fold(lesson.label), lesson.record));
  if (lessons.length === 0) return;
  const planned = await appSetting<PlannedLesson[]>(`phonics.lessons.${run.language}`);
  for (const lesson of lessons) {
    const at = planned.findIndex((item) => samePhonics(item.label, lesson.label));
    if (at < 0) {
      run.report.skipped.push(`phonics «${lesson.label}»: not in the lesson list of the general settings`);
      continue;
    }
    const params = { level: "A1", label: planned[at].label, kind: planned[at].kind, order_no: at + 1 };
    const round = await importAnswer(run, phonics, await newBatch(run, "P_H", params), { lesson: lesson.record, issues: [] });
    if (round.accepted.length > 0) tally(run.report, "phonics lessons", [remember(run, "phonics", fold(lesson.label), lesson.record)]);
  }
}
/**
 * The A1 path's lessons (P-A, PRD §8ج), one per batch, in the path's order; a lesson waits for its words. The ledger
 * keeps the whole source, so a lesson that moves in the order is written again with its new place.
 */
async function pathStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const unloaded = level.path.filter((lesson) => due(run, "path", lesson.code, lesson));
  if (unloaded.length === 0) return false;
  const codes = await wordCodes(tx, language);
  const { part, more, waiting } = nextPart(tried, "path", unloaded, (lesson) => lesson.code, PART.path, (lesson) => lesson.codes.every((code) => codes.has(code)));
  if (waiting > 0) run.report.skipped.push(`${waiting} path lessons use words not in the database`);
  for (const lesson of part) {
    const round = await importAnswer(run, pathLessons, await newBatch(run, "P_A", { code: lesson.code, order_no: lesson.order }), { lesson: lesson.record });
    if (round.accepted.length > 0 && round.rejected.length === 0) tally(run.report, "path lessons", [remember(run, "path", lesson.code, lesson)]);
  }
  return more;
}

const samePhonics = (a: string, b: string) => fold(a).replace(/\s+/g, " ").trim() === fold(b).replace(/\s+/g, " ").trim();

/** A level's steps in order: what each one needs is in by the time it runs. */
const STEPS: [string, Step][] = [
  ["units", unitStep],
  ["words", wordStep],
  ["forms", formsStep],
  ["grammar", grammarStep],
  ["tables", tableStep],
  ["sentences", sentenceStep],
  ["texts", textStep],
  ["dialogues", dialogueStep],
  ["find the mistake and writing", errorfixAndWriting],
  ["phonics", phonicsStep],
  ["path", pathStep],
];

/**
 * One level, step by step and part by part, each part in its own transaction (DECISIONS.md 3 Dec 2026): what a part
 * imports is approved and written to the ledger with it, so a load that stops (a restart, an error) keeps what it
 * did and the next start goes on from there. `batches` gets the batches of each part once it is kept.
 */
async function loadLevel(
  language: LanguageCode,
  level: PackLevel,
  pack: PackIndex,
  adminId: number | null,
  batches: number[],
  pause?: () => Promise<void>,
): Promise<LevelReport> {
  const report: LevelReport = { level: level.level, added: {}, updated: {}, rejected: [], skipped: [] };
  const tried: Tried = new Set();
  for (const [name, step] of STEPS) {
    for (let more = true; more; ) {
      // People using the app go first: the server start waits for a quiet moment before each part.
      await pause?.();
      const part: LevelReport = { level: level.level, added: {}, updated: {}, rejected: [], skipped: [] };
      const kept = await db
        .$transaction(
          async (tx) => {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK})`;
            const rows = await tx.contentPackItem.findMany({ where: { language }, select: { kind: true, key: true, hash: true } });
            const run: Run = {
              tx,
              language,
              adminId,
              batches: [],
              report: part,
              ledger: new Map(rows.map((row) => [ledgerKey(row.kind, row.key), row.hash])),
              loaded: [],
              pack,
            };
            const again = (await step(run, level, tried)) === true;
            await approve(tx, run.batches);
            await bringBack(run);
            const known = run.loaded.filter((item) => item.known);
            if (known.length > 0) await tx.contentPackItem.deleteMany({ where: { language, OR: known.map(({ kind, key }) => ({ kind, key })) } });
            if (run.loaded.length > 0)
              await tx.contentPackItem.createMany({ data: run.loaded.map(({ kind, key, hash }) => ({ language, kind, key, hash })), skipDuplicates: true });
            return { again, batches: run.batches };
          },
          { timeout: PART_TIMEOUT, maxWait: 60_000 },
        )
        .catch((error: unknown) => {
          // Where it stopped, for «خطاها»: «B1 sentences: …», with the original trace.
          const wrapped = new Error(`${level.level} ${name}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
          if (error instanceof Error && error.stack) wrapped.stack = `Error: ${wrapped.message}\n${error.stack.split("\n").slice(1).join("\n")}`;
          throw wrapped;
        });
      batches.push(...kept.batches);
      for (const [kind, n] of Object.entries(part.added)) count(report, kind, n);
      for (const [kind, n] of Object.entries(part.updated)) report.updated[kind] = (report.updated[kind] ?? 0) + n;
      report.rejected.push(...part.rejected);
      report.skipped.push(...part.skipped);
      more = kept.again;
    }
  }
  return report;
}

/**
 * A name of `names.txt` that is also a word of the lists (Pierre and pierre) comes in as a candidate, which the
 * teacher would settle on «حل کردن» with «اسم است». The pack already says it is a name, so it is settled here the
 * same way, one log row per name, and the sentence can be published. Returns the candidates left in the batch.
 */
async function settleNames(run: Run, batchId: number) {
  const { tx } = run;
  const sentence = { import_batch_id: batchId };
  const rows = await tx.sentenceWord.findMany({
    where: { candidate_reason: "name_matches_word", surface: { in: run.pack.names }, sentence },
    select: { id: true, sentence_id: true, surface: true },
  });
  if (rows.length > 0) {
    await tx.sentenceWord.updateMany({ where: { id: { in: rows.map((row) => row.id) } }, data: { kind: "name", word_id: null, candidate_reason: null, suspect: false } });
    await refreshDifficulty(tx, { sentenceIds: [...new Set(rows.map((row) => row.sentence_id))] });
    for (const surface of new Set(rows.map((row) => row.surface))) {
      const mine = rows.filter((row) => row.surface === surface);
      const after = { decision: "candidate_name", surface, sentences: new Set(mine.map((row) => row.sentence_id)).size };
      await logChange(tx, run.adminId, { action: "resolve", entity: "sentence", entityId: mine[0].sentence_id, before: null, after });
    }
  }
  const left = await tx.sentenceWord.findMany({ where: { candidate_reason: { not: null }, sentence }, select: { code_given: true, surface: true } });
  return new Set(left.map((row) => fold(row.code_given ?? row.surface))).size;
}

/** Approves what this run imported, as if a teacher had checked it (PRD §13.4). */
async function approve(tx: Tx, batchIds: number[]) {
  const mine = { import_batch_id: { in: batchIds }, status: { in: ["draft" as const, "needs_review" as const] } };
  const approved = { status: "approved" as const };
  await tx.word.updateMany({ where: mine, data: approved });
  await tx.concept.updateMany({ where: mine, data: approved });
  await tx.sentence.updateMany({ where: mine, data: approved });
  await tx.sentenceTarget.updateMany({ where: mine, data: approved });
  // A unit waits for its lesson, which a later part brings: the importer writes a lesson only onto a unit not yet approved.
  await tx.grammarUnit.updateMany({ where: { ...mine, lesson_fa: { not: null } }, data: approved });
  await tx.transformItem.updateMany({ where: mine, data: approved });
  await tx.translateItem.updateMany({ where: mine, data: approved });
  await tx.conjugationTable.updateMany({ where: mine, data: approved });
  await tx.text.updateMany({ where: mine, data: approved });
  await tx.dialogue.updateMany({ where: mine, data: approved });
  await tx.phonicsLesson.updateMany({ where: mine, data: approved });
  await tx.errorfixItem.updateMany({ where: mine, data: approved });
  await tx.writingTask.updateMany({ where: mine, data: approved });
}

/**
 * Ids of the packs' rows, per library list, so only they are published: a word loaded before its
 * sentences is published by the run that brings them. A pack row a teacher sent back to draft is not
 * approved, so it stays where the teacher put it.
 */
async function rowsOf(language: string): Promise<Partial<Record<LibrarySlug, Set<number>>>> {
  const batchIds = (await db.importBatch.findMany({ where: { language, prompt_version: PACK_VERSION }, select: { id: true } })).map((row) => row.id);
  const where = { where: { import_batch_id: { in: batchIds } }, select: { id: true } };
  const ids = (rows: { id: number }[]) => new Set(rows.map((row) => row.id));
  const out: Partial<Record<LibrarySlug, Set<number>>> = {
    words: ids(await db.word.findMany(where)),
    sentences: ids(await db.sentence.findMany(where)),
    units: ids(await db.grammarUnit.findMany(where)),
    tables: ids(await db.conjugationTable.findMany(where)),
    transforms: ids(await db.transformItem.findMany(where)),
    translations: ids(await db.translateItem.findMany(where)),
    texts: ids(await db.text.findMany(where)),
    dialogues: ids(await db.dialogue.findMany(where)),
    phonics: ids(await db.phonicsLesson.findMany(where)),
    errorfix: ids(await db.errorfixItem.findMany(where)),
    writing: ids(await db.writingTask.findMany(where)),
  };
  for (const slug of librarySlugs) if (out[slug]?.size === 0) delete out[slug];
  return out;
}

/** An item of the library found by its ledger key. */
type Found = { key: string; slug: LibrarySlug; row: StatusRow; level: string | null };

/** The rows of these ledger keys of one kind that is an item of its own (a word, a unit, a text, …). */
async function itemsOf(tx: Tx, language: string, kind: string, keys: string[]): Promise<Found[]> {
  if (keys.length === 0) return [];
  const select = { id: true, status: true, suspended: true } as const;
  const wanted = new Set(keys);
  switch (kind) {
    case "word":
      return (await tx.word.findMany({ where: { language, code: { in: keys } }, select: { ...select, code: true, level: true } })).map((row) => ({
        key: row.code,
        slug: "words",
        row,
        level: row.level,
      }));
    case "unit":
      return (await tx.grammarUnit.findMany({ where: { language, unit_code: { in: keys } }, select: { ...select, unit_code: true, level: true } })).map(
        (row) => ({ key: row.unit_code, slug: "units", row, level: row.level }),
      );
    case "table":
      return (await tx.conjugationTable.findMany({ where: { language }, select: { ...select, tense: true, word: { select: { code: true, level: true } } } }))
        .filter((row) => wanted.has(`${row.word.code}|${row.tense}`))
        .map((row) => ({ key: `${row.word.code}|${row.tense}`, slug: "tables", row, level: row.word.level }));
    case "sentence": {
      const byHash = new Map(keys.map((key) => [sentenceHash(key), key]));
      return (
        await tx.sentence.findMany({ where: { language, text_hash: { in: [...byHash.keys()] } }, select: { ...select, text_hash: true, level: true } })
      ).map((row) => ({ key: byHash.get(row.text_hash)!, slug: "sentences", row, level: row.level }));
    }
    case "text":
      return (await tx.text.findMany({ where: { language, code: { in: keys } }, select: { ...select, code: true, level: true } })).map((row) => ({
        key: row.code,
        slug: "texts",
        row,
        level: row.level,
      }));
    case "dialogue":
      return (await tx.dialogue.findMany({ where: { language, code: { in: keys } }, select: { ...select, code: true, level: true } })).map((row) => ({
        key: row.code,
        slug: "dialogues",
        row,
        level: row.level,
      }));
    case "errorfix": {
      // The key is the corrected sentence, compared as the importer compares it.
      const byKey = new Map(keys.map((key) => [fold(tidy(key)), key]));
      return (await tx.errorfixItem.findMany({ where: { language }, select: { ...select, marked_text: true, level: true } }))
        .filter((row) => byKey.has(fold(tidy(correctedText(row.marked_text)))))
        .map((row) => ({ key: byKey.get(fold(tidy(correctedText(row.marked_text))))!, slug: "errorfix", row, level: row.level }));
    }
    case "writing":
      return (await tx.writingTask.findMany({ where: { language, prompt_fa: { in: keys } }, select: { ...select, prompt_fa: true, level: true } })).map(
        (row) => ({ key: row.prompt_fa, slug: "writing", row, level: row.level }),
      );
    case "phonics":
      return (await tx.phonicsLesson.findMany({ where: { language }, select: { ...select, sound_label: true } })).flatMap((row) => {
        const key = keys.find((item) => samePhonics(item, row.sound_label));
        return key === undefined ? [] : [{ key, slug: "phonics" as const, row, level: null }];
      });
    default:
      return [];
  }
}

/** Kinds whose items keep their own status; a sentence, a target or a transform comes back through its importer. */
const BROUGHT_BACK = ["word", "unit", "table", "text", "dialogue", "writing", "phonics"];

/**
 * An item retired because its file had dropped it (`setAsideMissing`) comes back when the file has it again: approved,
 * with the targets or questions retired with it, and published with the rest of the load.
 */
async function bringBack(run: Run) {
  for (const kind of BROUGHT_BACK) {
    const keys = run.loaded.filter((item) => item.kind === kind).map((item) => item.key);
    for (const found of await itemsOf(run.tx, run.language, kind, keys)) {
      if (found.row.status === "retired") await moveItem(run.tx, found.slug, found.row, { status: "approved" }, run.adminId, "batch");
    }
  }
}

/** Ledger kinds no longer written: short translations and word notes come with their unit and word now. */
const OLD_KINDS = new Set(["translation", "word-note"]);
/** Kinds whose missing items need nothing retired: a unit's lesson goes with the unit, and a word keeps the forms it owns. */
const QUIET_KINDS = new Set(["grammar", "exception"]);
/** More than this share of a language's items missing at once is a broken file rather than an edit (and over a few). */
const MISSING_SHARE = 0.25;
const MISSING_FEW = 20;

/** Every ledger key the pack has now. */
function packKeys(pack: Pack): Set<string> {
  const keys = new Set<string>();
  const add = (kind: string, key: string) => keys.add(ledgerKey(kind, key));
  for (const level of pack.levels) {
    for (const unit of level.units) {
      add("unit", unit.listItem.unit_code);
      add("grammar", unit.listItem.unit_code);
    }
    for (const item of level.words) add("word", item.word.code);
    for (const item of level.exceptions) add("exception", `${item.code}|${item.surface}`);
    for (const table of level.tables) add("table", `${table.verb.word.code}|${table.tense}`);
    for (const record of level.sentences) add("sentence", record.text);
    for (const text of level.texts) add("text", text.code);
    for (const dialogue of level.dialogues) add("dialogue", dialogue.code);
    for (const item of level.errorfix) add("errorfix", item.key);
    for (const task of level.writing) add("writing", task.key);
    for (const lesson of level.phonics) add("phonics", fold(lesson.label));
    for (const lesson of level.path) add("path", lesson.code);
  }
  return keys;
}

/**
 * Items loaded before that the files no longer have are retired (owner 3 Dec 2026: the files are the content): a word
 * with its targets, a unit with its targets, transforms and short translations, a table, a text, a dialogue, a
 * find-the-mistake item, a writing task, a phonics lesson. A sentence of the sentence files loses its word targets and
 * is retired itself when nothing else uses it. Each comes back when its file has it again (`bringBack`). Only after a
 * load of a pack without errors (an item with an error is left out of the pack, not taken out of the files), only for
 * the language's levels, and never more than a quarter of its items at once.
 */
async function setAsideMissing(pack: Pack, report: LanguageReport, adminId: number | null, log: (line: string) => void) {
  const language = pack.language;
  const levels = pack.levels.map((level) => level.level);
  const present = packKeys(pack);
  const stillThere = new Set(pack.levels.flatMap((level) => level.sentences.map((record) => sentenceHash(record.text))));
  await db.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK})`;
      const rows = await tx.contentPackItem.findMany({ where: { language, kind: { not: FINGERPRINT.kind } }, select: { kind: true, key: true } });
      const gone = rows.filter((row) => !present.has(ledgerKey(row.kind, row.key)));
      const missing = gone.filter((row) => !OLD_KINDS.has(row.kind) && !QUIET_KINDS.has(row.kind));
      const items = rows.filter((row) => !OLD_KINDS.has(row.kind) && !QUIET_KINDS.has(row.kind)).length;
      const done = gone.filter((row) => !missing.includes(row));
      if (missing.length > MISSING_FEW && missing.length > items * MISSING_SHARE) {
        report.missing = `${missing.length} of the ${items} items loaded before are not in the files any more; none was retired, since so many at once is likely a broken file (npm run content:check -- ${language})`;
        log(`${language}: ${report.missing}`);
        missing.length = 0;
      }
      for (const kind of new Set(missing.map((row) => row.kind))) {
        const keys = missing.filter((row) => row.kind === kind).map((row) => row.key);
        if (kind === "path") {
          // A path lesson is not an item of the library: it is retired here, with the sentences only it used.
          for (const lesson of await tx.pathLesson.findMany({ where: { language, code: { in: keys }, status: { not: "retired" } } })) {
            await tx.pathLesson.update({ where: { id: lesson.id }, data: { status: "retired" } });
            await dropUnusedSentences(tx, language, pathSentenceIds(lesson.body), { by: adminId });
            report.retired.push(`path «${lesson.code}»`);
          }
          done.push(...missing.filter((row) => row.kind === kind));
          continue;
        }
        const found = await itemsOf(tx, language, kind, kind === "sentence" ? keys.filter((key) => !stillThere.has(sentenceHash(key))) : keys);
        const outside = new Set(found.filter((item) => item.level && !levels.includes(item.level)).map((item) => item.key));
        for (const item of found) {
          if (outside.has(item.key) || item.row.status === "retired") continue;
          if (kind === "sentence") {
            // Texts, dialogues and units may use the same sentence: only its word targets were this file's.
            const targets = await tx.sentenceTarget.findMany({
              where: { sentence_id: item.row.id, target_type: "word", status: { not: "retired" } },
              select: { id: true },
            });
            await setAsideTargets(
              tx,
              adminId,
              targets.map((target) => target.id),
            );
            await dropUnusedSentences(tx, language, [item.row.id], { by: adminId });
          } else await moveItem(tx, item.slug, item.row, { status: "retired" }, adminId, "batch");
          report.retired.push(`${kind} «${item.key}»`);
        }
        done.push(...missing.filter((row) => row.kind === kind && !outside.has(row.key)));
      }
      for (let at = 0; at < done.length; at += 1000) {
        await tx.contentPackItem.deleteMany({ where: { language, OR: done.slice(at, at + 1000).map(({ kind, key }) => ({ kind, key })) } });
      }
    },
    { timeout: PART_TIMEOUT, maxWait: 60_000 },
  );
  if (report.retired.length > 0)
    log(
      `${language}: retired ${report.retired.length} items the files no longer have: ${report.retired.slice(0, 10).join(", ")}${report.retired.length > 10 ? ", …" : ""}`,
    );
}

/**
 * The levels of one language's pack, in parts (`loadLevel`); after each level what is ready is published. If a part
 * fails, what the level kept before it is still published and the error is thrown: the next start goes on from there.
 */
export async function loadPack(
  pack: Pack,
  options: { adminId?: number | null; log?: (line: string) => void; pause?: () => Promise<void> } = {},
): Promise<LanguageReport> {
  const log = options.log ?? (() => {});
  const language = pack.language;
  const adminId = options.adminId ?? null;
  const report: LanguageReport = { language, packErrors: pack.errors.length, levels: [], published: 0, blocked: 0, held: [], demoRemoved: false, retired: [] };
  if (pack.words.length === 0) return report;
  const index: PackIndex = { names: pack.names, sentences: sentenceGroups(pack) };

  // The French demo's words share codes with the real ones; it goes before the real content comes in.
  if (language === "fr" && (await demoStatus()).loaded) {
    report.demoRemoved = (await removeDemo()).removed;
    log("Removed the French demo.");
  }

  try {
    for (const level of pack.levels) {
      const lists = [level.words, level.units, level.sentences, level.tables, level.texts, level.dialogues, level.errorfix, level.writing, level.phonics];
      if (lists.every((list) => list.length === 0)) continue;
      const started = Date.now();
      const batches: number[] = [];
      let failure: unknown = null;
      try {
        const levelReport = await loadLevel(language, level, index, adminId, batches, options.pause);
        report.levels.push(levelReport);
        const added = [
          ...Object.entries(levelReport.added).map(([kind, n]) => `${n} ${kind}`),
          ...Object.entries(levelReport.updated).map(([kind, n]) => `${n} ${kind} updated`),
        ].join(", ");
        const seconds = Math.round((Date.now() - started) / 1000);
        log(`${language} ${level.level}: ${added || "nothing new"}${levelReport.rejected.length ? `; ${levelReport.rejected.length} rejected` : ""}${levelReport.skipped.length ? `; ${levelReport.skipped.length} skipped` : ""} (${seconds} s)`);
        for (const line of [...levelReport.rejected, ...levelReport.skipped].slice(0, 20)) log(`  ${line}`);
      } catch (error) {
        failure = error;
        log(`${language} ${level.level}: stopped after ${batches.length} batches were kept`);
      }
      if (batches.length > 0) {
        const result = await publishReady(language, adminId, await rowsOf(language));
        report.published += result.published;
        report.blocked = result.blocked;
        report.held = result.held;
        log(`${language} ${level.level}: published ${result.published}, ${result.blocked} not ready (sent to «خطاها»)`);
      }
      if (failure) throw failure;
    }
    // What the files no longer have leaves the app; with an error in the pack an item may only be left out of it.
    if (pack.errors.length === 0) await setAsideMissing(pack, report, adminId, log);
    else log(`${language}: the pack has errors, so nothing missing from the files is retired at this start`);
  } finally {
    contentChanged();
  }
  return report;
}

/** The ledger row that remembers what the last complete load of a language was built from. */
const FINGERPRINT = { kind: "_pack", key: "fingerprint" } as const;

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)]))
    .sort();
}

/** What a pack is built and loaded with besides its own files and code: data, database shape and libraries. */
const PACK_DATA = ["data", "prisma/schema.prisma", "package-lock.json"];

/**
 * What a language's pack is built from at a server start: the code the start-up load runs (`packCodeFiles`), the data
 * and libraries it reads, the pack's files and the two settings the build reads. A deploy that changes anything else
 * keeps it, so the start does not build and check every pack again: on the live server that took about an hour of the
 * processor and the database after each deploy (DECISIONS.md 3 and 5 Dec 2026). Null outside a built app, so a
 * developer's `npm run content:load` always builds the pack.
 */
export function packFingerprint(language: LanguageCode, levels: unknown, tenses: unknown, root = process.cwd()): string | null {
  if (!existsSync(join(root, ".next", "BUILD_ID"))) return null;
  const hash = createHash("sha256").update(`${PACK_VERSION}\n${language}\n${JSON.stringify(levels)}\n${JSON.stringify(tenses)}\n`);
  const data = PACK_DATA.flatMap((part) => {
    const path = join(root, part);
    if (!existsSync(path)) return [];
    return statSync(path).isDirectory() ? filesUnder(path).map((file) => relative(root, file)) : [part];
  });
  for (const file of [...packCodeFiles(root), ...data]) hash.update(`${file}\n`).update(readFileSync(join(root, file)));
  const dir = join(root, "content", language);
  for (const file of filesUnder(dir)) hash.update(`${relative(dir, file)}\n`).update(readFileSync(file));
  return hash.digest("hex").slice(0, 16);
}

/**
 * Every language with a pack. Levels follow `levels.<language>`; tables follow `conjugation.tenses.<language>`.
 * `skipUnchanged` (the server start): a language whose fingerprint is the one of its last complete load is not
 * built again. Building a pack takes minutes and hundreds of megabytes even when nothing is new, and a server
 * that restarts would pay it every time (DECISIONS.md 2 Dec 2026).
 */
export async function loadPacks(
  options: {
    languages?: LanguageCode[];
    adminId?: number | null;
    log?: (line: string) => void;
    skipUnchanged?: boolean;
    contentRoot?: string;
    /** Waits for a quiet moment of the app before each part (the server start, scripts/content/load.ts). */
    pause?: () => Promise<void>;
  } = {},
): Promise<LanguageReport[]> {
  const out: LanguageReport[] = [];
  for (const language of options.languages ?? (["fr", "de"] as LanguageCode[])) {
    // One language that fails never keeps the other from loading; the error shows on «خطاها» (DECISIONS.md 3 Dec 2026).
    let report: LanguageReport;
    let levels: string[] = [];
    let fingerprint: string | null = null;
    try {
      const [levelList, tenses] = await Promise.all([appSetting<string[]>(`levels.${language}`), appSetting<Record<string, string[]>>(`conjugation.tenses.${language}`)]);
      levels = levelList;
      fingerprint = options.skipUnchanged ? packFingerprint(language, levels, tenses) : null;
      const last = fingerprint
        ? await db.contentPackItem.findUnique({ where: { language_kind_key: { language, ...FINGERPRINT } }, select: { hash: true } })
        : null;
      // The French demo loaded at this start still has to make way for the real content.
      const demo = language === "fr" && (await demoStatus()).loaded;
      if (fingerprint && last?.hash === fingerprint && !demo) {
        options.log?.(`${language}: nothing changed since the last load`);
        report = { language, packErrors: 0, levels: [], published: 0, blocked: 0, held: [], demoRemoved: false, retired: [], unchanged: true };
      } else {
        const pack = buildPack(language, { levels, tenses, contentRoot: options.contentRoot });
        if (pack.errors.length > 0) options.log?.(`${language}: the pack has ${pack.errors.length} errors (npm run content:check); what is clean is loaded`);
        report = await loadPack(pack, options);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      options.log?.(`${language}: the load stopped (${message}); what was loaded stays, and the next start goes on from there`);
      const code = await logError(`job content-load ${language}`, error);
      report = { language, packErrors: 0, levels: [], published: 0, blocked: 0, held: [], demoRemoved: false, retired: [], failed: `${code}: ${message}` };
    }
    out.push(report);
    if (levels.length === 0) continue;

    // The levels open as the release file says, also after a load that stopped: what was kept may be enough for them.
    try {
      await releaseStep(report, levels, options);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      options.log?.(`${language}: the release file could not be applied (${message})`);
      // scripts/content/load.ts sends it to «خطاها» with the release file's other problems.
      report.releaseErrors = [...(report.releaseErrors ?? []), `the release file could not be applied: ${message}`];
    }

    // Only a clean load is remembered: anything rejected or skipped, or a stop, is tried again at the next start. A level
    // that did not open needs no new build: the release file is applied at every start, built or not.
    const clean =
      !report.unchanged && !report.failed && !report.missing && report.levels.every((level) => level.rejected.length === 0 && level.skipped.length === 0);
    if (fingerprint && clean) {
      await db.contentPackItem.upsert({
        where: { language_kind_key: { language, ...FINGERPRINT } },
        create: { language, ...FINGERPRINT, hash: fingerprint },
        update: { hash: fingerprint, loaded_at: new Date() },
      });
    }
  }
  return out;
}

/** Applies `content/<language>/release.json` after a load (or a skipped one), and says what changed. */
async function releaseStep(report: LanguageReport, levels: string[], options: { adminId?: number | null; log?: (line: string) => void; contentRoot?: string }) {
  const { release, errors } = readRelease(report.language, levels, options.contentRoot);
  report.releaseErrors = errors;
  for (const error of errors) options.log?.(error);
  // The A1 path's own release (PRD §8ج.1), written only when it changed: every write of app_setting reloads the content.
  const path = readPathRelease(report.language, options.contentRoot);
  report.releaseErrors.push(...path.errors);
  const key = `path.release.${report.language}`;
  const stored = await db.appSetting.findUnique({ where: { key } });
  if (path.errors.length === 0 && JSON.stringify(stored?.value ?? null) !== JSON.stringify(path.release)) {
    await db.appSetting.upsert({ where: { key }, create: { key, value: path.release, updated_by: options.adminId ?? null }, update: { value: path.release } });
    options.log?.(`${report.language}: path ${path.release.live ? "open to everyone" : path.release.testers ? "open to testers" : "closed"}`);
  }
  if (!release) return;
  report.release = await applyRelease(report.language, release, levels, options.adminId ?? null);
  const { opened, closed, live, problems } = report.release;
  if (opened.length) options.log?.(`${report.language}: opened ${opened.join(", ")}`);
  if (closed.length) options.log?.(`${report.language}: closed ${closed.join(", ")}`);
  if (live) options.log?.(`${report.language}: ${live.to ? "shown in the app" : "hidden from the app"}`);
  for (const problem of problems) options.log?.(`${report.language}: ${problem.split("\n")[0]}`);
}
