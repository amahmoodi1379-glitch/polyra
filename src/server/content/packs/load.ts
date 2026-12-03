import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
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
import { phonics, type PlannedLesson } from "../kinds/phonics";
import { translations } from "../kinds/translations";
import { sentences } from "../kinds/sentences";
import { texts } from "../kinds/texts";
import type { ContentKind, Tx } from "../kinds/types";
import { unitList } from "../kinds/unit-list";
import { words } from "../kinds/words";
import { writing } from "../kinds/writing";
import type { LanguageCode } from "../languages";
import { logChange } from "../library/log";
import { librarySlugs, type LibrarySlug } from "../library/slugs";
import { fold } from "@/engine/tokens";
import { describeProblem } from "../problems";
import { publishReady } from "../publish/run";
import { refreshDifficulty } from "../text-difficulty";
import { mergeRound, type RoundResult } from "../report";
import { buildPack, hashOf, type Pack, type PackLevel } from "./build";
import { applyRelease, readRelease, type ReleaseResult } from "./release";

/**
 * Loads the content packs into the database at server start (owner, 18 Nov 2026: Claude writes the
 * content and it is published straight away; teachers edit and delete freely). Every item goes through
 * the panel's own importer, so it passes the same checks as any other content. Each item is loaded
 * once: `content_pack_item` remembers it, so an item a teacher deleted or changed is left alone. New
 * items in the files come in at the next start. Rows of this run are approved and then published when
 * their publish conditions hold. Which levels are open and whether the language is shown come from
 * `content/<language>/release.json` (`release.ts`, owner 3 Dec 2026: the panel changes no content).
 */

export const PACK_VERSION = "pack-1";
const PACK_MODEL = "Claude (content packs)";
const LOCK = 8_224_017; // pg_advisory_xact_lock key: one loader at a time
const SENTENCE_BATCH = 200;
/**
 * How much one transaction takes on (DECISIONS.md 3 Dec 2026). A whole level in one transaction ran past its hour on
 * a busy server and was rolled back every time, so a level is loaded in parts and each part is kept when it is done.
 */
const PART = { grammar: 6, tables: 1000, sentences: 1000, texts: 30, dialogues: 10 } as const;
const PART_TIMEOUT = 30 * 60_000;

export type LevelReport = { level: string; added: Record<string, number>; rejected: string[]; skipped: string[] };
export type LanguageReport = {
  language: LanguageCode;
  packErrors: number;
  levels: LevelReport[];
  published: number;
  blocked: number;
  /** What kept items of this load from being published: one line each, the first ones. */
  held: string[];
  demoRemoved: boolean;
  /** True when the pack was not built again (nothing changed); the release file is applied all the same. */
  unchanged?: boolean;
  /** Why the load of this language stopped; what was loaded before it stays (the next start goes on from there). */
  failed?: string;
  release?: ReleaseResult;
  releaseErrors?: string[];
};

type Ledger = Set<string>;
/** One transaction of a level's load: what it imports is approved and remembered in the ledger with it. */
type Run = { tx: Tx; language: LanguageCode; adminId: number | null; batches: number[]; report: LevelReport; ledger: Ledger; loaded: { kind: string; key: string; hash: string }[]; names: string[] };
/** Kept between the transactions of a level: the items already tried, so one the importer rejects is not tried again. */
type Tried = Set<string>;
/** One step of a level's load, in its own transaction; true while it has another part to do. */
type Step = (run: Run, level: PackLevel, tried: Tried) => Promise<boolean | void>;

const ledgerKey = (kind: string, key: string) => `${kind}|${key}`;
const fresh = (run: Run, kind: string, key: string) => !run.ledger.has(ledgerKey(kind, key));
function remember(run: Run, kind: string, key: string, value: unknown) {
  run.loaded.push({ kind, key, hash: hashOf(value) });
  run.ledger.add(ledgerKey(kind, key));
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

/** One answer through its importer; what it rejects is reported, never thrown. */
async function importAnswer(run: Run, kind: ContentKind, batch: ImportBatch, answer: Record<string, unknown>): Promise<RoundResult> {
  const content = answerRecords(kind, answer);
  if (!content) throw new Error(`Pack answer for ${kind.kind} has none of its keys`);
  const round = await kind.importRecords(run.tx, batch, content.records, content.parts, run.adminId);
  for (const item of round.rejected) run.report.rejected.push(`${kind.kind} ${item.label}: ${item.problems.map((problem) => describeProblem(problem, "chatbot")).join("; ")}`);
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
const count = (report: LevelReport, kind: string, n: number) => (report.added[kind] = (report.added[kind] ?? 0) + n);

/** Codes of the words in the database now (a word a teacher deleted is gone; its sentences wait). */
async function wordCodes(tx: Tx, language: string) {
  return new Set((await tx.word.findMany({ where: { language, status: { not: "retired" } }, select: { code: true } })).map((row) => row.code));
}
const tokenCodes = (tokens: { code: string | null }[]) => tokens.map((token) => token.code).filter((code): code is string => code !== null);
async function unitIds(tx: Tx, language: string, codes: string[]) {
  return new Map((await tx.grammarUnit.findMany({ where: { language, unit_code: { in: codes } }, select: { id: true, unit_code: true } })).map((row) => [row.unit_code, row.id]));
}

/** Grammar units first: words and tables point at them. */
async function unitStep(run: Run, level: PackLevel) {
  const units = level.units.filter((unit) => fresh(run, "unit", unit.listItem.unit_code));
  if (units.length === 0) return;
  const answer = { units: units.map((unit) => unit.listItem), issues: [] };
  const round = await importAnswer(run, unitList, await newBatch(run, "P_U", { level: level.level }), answer);
  const ok = accepted(round);
  for (const unit of units) if (ok.has(unit.listItem)) remember(run, "unit", unit.listItem.unit_code, unit.listItem);
  count(run.report, "units", ok.size);
}

/** A level's words in one batch: a phrase and a colloquial word are checked against the other words of their batch. */
async function wordStep(run: Run, level: PackLevel) {
  const waiting = level.words.filter((item) => fresh(run, "word", item.word.code));
  if (waiting.length === 0) return;
  const round = await importAnswer(run, words, await newBatch(run, "P_W", { level: level.level, word_ids: [] }), { words: waiting.map((item) => item.word) });
  const ok = accepted(round);
  for (const item of waiting) if (ok.has(item.word)) remember(run, "word", item.word.code, item.word);
  count(run.report, "words", ok.size);
}

/** Notes added to words loaded before, and the forms a word owns (`exceptions`). */
async function notesAndForms(run: Run, level: PackLevel) {
  const { tx, language } = run;
  await loadWordNotes(run, level);
  const exceptions = level.exceptions.filter((item) => fresh(run, "exception", `${item.code}|${item.surface}`));
  if (exceptions.length === 0) return;
  const ids = new Map((await tx.word.findMany({ where: { language, code: { in: exceptions.map((item) => item.code) } }, select: { id: true, code: true } })).map((row) => [row.code, row.id]));
  for (const item of exceptions) {
    const wordId = ids.get(item.code);
    if (!wordId) continue;
    await tx.formException.upsert({ where: { word_id_surface: { word_id: wordId, surface: item.surface } }, create: { word_id: wordId, surface: item.surface }, update: {} });
    remember(run, "exception", `${item.code}|${item.surface}`, item);
  }
}

/** Lessons of the units: only for a unit that is still there and whose sentences use words that are. */
async function grammarStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const waiting = level.units.filter((unit) => fresh(run, "grammar", unit.listItem.unit_code));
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
    const round = await importAnswer(run, grammar, await newBatch(run, "P_G", { level: level.level, unit_id: unitId, unit_code: code }), unit.answer);
    if (round.accepted.some((item) => item.part === "unit")) remember(run, "grammar", code, unit.answer);
    count(run.report, "grammar targets", round.accepted.filter((item) => item.part === "targets").length);
  }
  return more;
}

/**
 * Short translations added to the file of a unit loaded before come in on their own (P-TR). New means the unit's
 * first load did not bring that Persian sentence and no later load did, so one a teacher deleted or changed stays
 * as the teacher left it.
 */
async function translationStep(run: Run, level: PackLevel) {
  const { tx, language } = run;
  const units = level.units.filter((unit) => !fresh(run, "grammar", unit.listItem.unit_code));
  if (units.length === 0) return;
  const unitRows = await unitIds(tx, language, units.map((unit) => unit.listItem.unit_code));
  const codes = await wordCodes(tx, language);
  const loaded = unitTranslationsLoaded(await tx.importBatch.findMany({ where: { language, prompt_kind: "P_G", prompt_version: PACK_VERSION }, select: { raw_output: true } }));
  for (const unit of units) {
    const code = unit.listItem.unit_code;
    const unitId = unitRows.get(code);
    if (!unitId) continue;
    type Translation = { prompt_fa: string; tokens: { code: string | null }[] };
    const before = loaded.get(code) ?? new Set<string>();
    const records = (unit.answer as { translations: Translation[] }).translations.filter((item) => !before.has(item.prompt_fa) && fresh(run, "translation", `${code}|${item.prompt_fa}`));
    const ready = records.filter((item) => tokenCodes(item.tokens).every((word) => codes.has(word)));
    if (ready.length < records.length) run.report.skipped.push(`translations of ${code}: ${records.length - ready.length} use words not in the database`);
    if (ready.length === 0) continue;
    const round = await importAnswer(run, translations, await newBatch(run, "P_TR", { level: level.level, unit_id: unitId, unit_code: code }), { unit_code: code, translations: ready, issues: [] });
    const ok = accepted(round);
    for (const item of ready) if (ok.has(item)) remember(run, "translation", `${code}|${item.prompt_fa}`, item);
    count(run.report, "translations", ok.size);
  }
}

async function tableStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const waiting = level.tables.filter((table) => fresh(run, "table", `${table.verb.word.code}|${table.tense}`));
  if (waiting.length === 0) return false;
  const codes = await wordCodes(tx, language);
  const unitsThere = new Set((await tx.grammarUnit.findMany({ where: { language }, select: { unit_code: true } })).map((row) => row.unit_code));
  const ready = waiting.filter((table) => codes.has(table.verb.word.code) && unitsThere.has(table.unit_code));
  const { part, more } = nextPart(tried, "table", ready, (table) => `${table.verb.word.code}|${table.tense}`, PART.tables);
  if (part.length === 0) return false;
  const records = part.map((table) => ({ verb: table.verb.word.code, tense: table.tense, unit_code: table.unit_code, forms: table.forms, accepted_variants: table.accepted_variants, review_card: table.review_card }));
  const round = await importAnswer(run, conjugation, await newBatch(run, "P_X", { level: level.level }), { tables: records });
  const ok = accepted(round);
  for (const record of records) if (ok.has(record)) remember(run, "table", `${record.verb}|${record.tense}`, record);
  count(run.report, "tables", ok.size);
  return more;
}

async function sentenceStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const unloaded = level.sentences.filter((sentence) => fresh(run, "sentence", sentence.text));
  if (unloaded.length === 0) return false;
  const codes = await wordCodes(tx, language);
  const ready = (sentence: PackLevel["sentences"][number]) => [...tokenCodes(sentence.tokens), ...sentence.targets.map((target) => target.target)].every((code) => codes.has(code));
  const { part, more, waiting } = nextPart(tried, "sentence", unloaded, (sentence) => sentence.text, PART.sentences, ready);
  if (waiting > 0) run.report.skipped.push(`${waiting} sentences use words not in the database`);
  for (let at = 0; at < part.length; at += SENTENCE_BATCH) {
    const chunk = part.slice(at, at + SENTENCE_BATCH);
    const targets = new Set(chunk.flatMap((sentence) => sentence.targets.map((target) => target.target)));
    const wordIds = (await tx.word.findMany({ where: { language, code: { in: [...targets] } }, select: { id: true } })).map((row) => row.id);
    const round = await importAnswer(run, sentences, await newBatch(run, "P_S", { level: level.level, word_ids: wordIds }), { sentences: chunk, issues: [] });
    const ok = accepted(round);
    for (const sentence of chunk) if (ok.has(sentence)) remember(run, "sentence", sentence.text, sentence);
    count(run.report, "sentences", ok.size);
  }
  return more;
}

/** Texts after the sentences: theirs use the words above. One batch per band (A2 has two): a batch's length and kinds are its band's. */
async function textStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const unloaded = level.texts.filter((text) => fresh(run, "text", text.code));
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
    for (const text of inBand) if (ok.has(text.answer)) remember(run, "text", text.code, text.answer);
    count(run.report, "texts", ok.size);
  }
  return more;
}

/** Situational dialogues, one per batch (P-D): their lines and choices are sentences of the words above. */
async function dialogueStep(run: Run, level: PackLevel, tried: Tried) {
  const { tx, language } = run;
  const unloaded = level.dialogues.filter((dialogue) => fresh(run, "dialogue", dialogue.code));
  if (unloaded.length === 0) return false;
  const codes = await wordCodes(tx, language);
  const { part, more, waiting } = nextPart(tried, "dialogue", unloaded, (dialogue) => dialogue.code, PART.dialogues, (dialogue) => dialogue.codes.every((code) => codes.has(code)));
  if (waiting > 0) run.report.skipped.push(`${waiting} dialogues use words not in the database`);
  for (const dialogue of part) {
    const round = await importAnswer(run, dialogues, await newBatch(run, "P_D", { level: level.level, code: dialogue.code, situation: dialogue.situation }), dialogue.answer);
    if (round.accepted.length > 0) remember(run, "dialogue", dialogue.code, dialogue.answer);
    count(run.report, "dialogues", round.accepted.length);
  }
  return more;
}

/** Find the mistake (P-E) and guided writing (P-WR), B1 and B2: an item waits for its words and units. */
async function errorfixAndWriting(run: Run, level: PackLevel) {
  const { tx, language } = run;
  const waitingErrorfix = level.errorfix.filter((item) => fresh(run, "errorfix", item.key));
  const waitingWriting = level.writing.filter((task) => fresh(run, "writing", task.key));
  if (waitingErrorfix.length === 0 && waitingWriting.length === 0) return;
  const codes = await wordCodes(tx, language);
  const unitCodes = new Set((await tx.grammarUnit.findMany({ where: { language }, select: { unit_code: true } })).map((row) => row.unit_code));
  const readyErrorfix = waitingErrorfix.filter((item) => item.codes.every((code) => codes.has(code)) && (item.record.unit_codes as string[]).every((code) => unitCodes.has(code)));
  if (readyErrorfix.length < waitingErrorfix.length) run.report.skipped.push(`${waitingErrorfix.length - readyErrorfix.length} find-the-mistake items use words or units not in the database`);
  if (readyErrorfix.length > 0) {
    const round = await importAnswer(run, errorfix, await newBatch(run, "P_E", { level: level.level, count: readyErrorfix.length }), { items: readyErrorfix.map((item) => item.record), issues: [] });
    const ok = accepted(round);
    for (const item of readyErrorfix) if (ok.has(item.record)) remember(run, "errorfix", item.key, item.record);
    count(run.report, "find the mistake", ok.size);
  }
  const readyWriting = waitingWriting.filter((task) => task.codes.every((code) => codes.has(code)));
  if (readyWriting.length < waitingWriting.length) run.report.skipped.push(`${waitingWriting.length - readyWriting.length} writing tasks use words not in the database`);
  if (readyWriting.length > 0) {
    const round = await importAnswer(run, writing, await newBatch(run, "P_WR", { level: level.level, count: readyWriting.length }), { tasks: readyWriting.map((task) => task.record), issues: [] });
    const ok = accepted(round);
    for (const task of readyWriting) if (ok.has(task.record)) remember(run, "writing", task.key, task.record);
    count(run.report, "writing tasks", ok.size);
  }
}

/** Phonics lessons: the teacher's list (`phonics.lessons.<language>`) names them and gives their place. */
async function phonicsStep(run: Run, level: PackLevel) {
  const lessons = level.phonics.filter((lesson) => fresh(run, "phonics", fold(lesson.label)));
  if (lessons.length === 0) return;
  const planned = await appSetting<PlannedLesson[]>(`phonics.lessons.${run.language}`);
  const same = (a: string, b: string) => fold(a).replace(/\s+/g, " ").trim() === fold(b).replace(/\s+/g, " ").trim();
  for (const lesson of lessons) {
    const at = planned.findIndex((item) => same(item.label, lesson.label));
    if (at < 0) {
      run.report.skipped.push(`phonics «${lesson.label}»: not in the lesson list of the general settings`);
      continue;
    }
    const params = { level: "A1", label: planned[at].label, kind: planned[at].kind, order_no: at + 1 };
    const round = await importAnswer(run, phonics, await newBatch(run, "P_H", params), { lesson: lesson.record, issues: [] });
    if (round.accepted.length > 0) remember(run, "phonics", fold(lesson.label), lesson.record);
    count(run.report, "phonics lessons", round.accepted.length);
  }
}

/** A level's steps in order: what each one needs is in by the time it runs. */
const STEPS: [string, Step][] = [
  ["units", unitStep],
  ["words", wordStep],
  ["notes and forms", notesAndForms],
  ["grammar", grammarStep],
  ["translations", translationStep],
  ["tables", tableStep],
  ["sentences", sentenceStep],
  ["texts", textStep],
  ["dialogues", dialogueStep],
  ["find the mistake and writing", errorfixAndWriting],
  ["phonics", phonicsStep],
];

/**
 * One level, step by step and part by part, each part in its own transaction (DECISIONS.md 3 Dec 2026): what a part
 * imports is approved and written to the ledger with it, so a load that stops (a restart, an error) keeps what it
 * did and the next start goes on from there. `batches` gets the batches of each part once it is kept.
 */
async function loadLevel(language: LanguageCode, level: PackLevel, names: string[], adminId: number | null, batches: number[]): Promise<LevelReport> {
  const report: LevelReport = { level: level.level, added: {}, rejected: [], skipped: [] };
  const tried: Tried = new Set();
  for (const [name, step] of STEPS) {
    for (let more = true; more; ) {
      const part: LevelReport = { level: level.level, added: {}, rejected: [], skipped: [] };
      const kept = await db
        .$transaction(
          async (tx) => {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK})`;
            const rows = await tx.contentPackItem.findMany({ where: { language }, select: { kind: true, key: true } });
            const run: Run = { tx, language, adminId, batches: [], report: part, ledger: new Set(rows.map((row) => ledgerKey(row.kind, row.key))), loaded: [], names };
            const again = (await step(run, level, tried)) === true;
            await approve(tx, run.batches);
            if (run.loaded.length > 0) await tx.contentPackItem.createMany({ data: run.loaded.map((item) => ({ language, ...item })), skipDuplicates: true });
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
      report.rejected.push(...part.rejected);
      report.skipped.push(...part.skipped);
      more = kept.again;
    }
  }
  return report;
}

/**
 * A note added to the file of a word loaded before (the «link with Persian» notes, owner 27 Nov 2026) comes
 * in once, and only onto a word that still has no note and that no teacher has edited: a note a teacher
 * wrote, changed or deleted stays as they left it. The change is written to the change log like an edit.
 */
async function loadWordNotes(run: Run, level: PackLevel) {
  const { tx, language } = run;
  const noted = level.words.filter((item) => item.word.note_fa && !fresh(run, "word", item.word.code) && fresh(run, "word-note", `${item.word.code}|${item.word.note_fa}`));
  if (noted.length === 0) return;
  const rows = new Map((await tx.word.findMany({ where: { language, code: { in: noted.map((item) => item.word.code) } }, select: { id: true, code: true, note_fa: true } })).map((row) => [row.code, row]));
  const edited = new Set(
    (await tx.adminLog.findMany({ where: { entity: "word", action: { in: ["edit", "revert"] }, entity_id: { in: [...rows.values()].map((row) => String(row.id)) } }, select: { entity_id: true } })).map((row) => row.entity_id),
  );
  let added = 0;
  for (const item of noted) {
    const note = item.word.note_fa as string;
    const row = rows.get(item.word.code);
    remember(run, "word-note", `${item.word.code}|${note}`, note);
    if (!row || row.note_fa || edited.has(String(row.id))) continue;
    await tx.word.update({ where: { id: row.id }, data: { note_fa: note } });
    await logChange(tx, run.adminId, { action: "edit", entity: "word", entityId: row.id, before: { note_fa: null }, after: { note_fa: note } });
    added++;
  }
  if (added > 0) count(run.report, "word notes", added);
}

/** The Persian sentences of the short translations each unit's pack load brought, from the answers of its P-G batches. */
export function unitTranslationsLoaded(batches: { raw_output: string | null }[]): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const batch of batches) {
    if (!batch.raw_output) continue;
    const answer = JSON.parse(batch.raw_output) as { unit?: { unit_code?: string }; translations?: { prompt_fa?: string }[] };
    const code = answer.unit?.unit_code;
    if (!code) continue;
    const set = out.get(code) ?? new Set<string>();
    for (const item of answer.translations ?? []) if (item.prompt_fa) set.add(item.prompt_fa);
    out.set(code, set);
  }
  return out;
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
    where: { candidate_reason: "name_matches_word", surface: { in: run.names }, sentence },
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

/**
 * The levels of one language's pack, in parts (`loadLevel`); after each level what is ready is published. If a part
 * fails, what the level kept before it is still published and the error is thrown: the next start goes on from there.
 */
export async function loadPack(pack: Pack, options: { adminId?: number | null; log?: (line: string) => void } = {}): Promise<LanguageReport> {
  const log = options.log ?? (() => {});
  const language = pack.language;
  const adminId = options.adminId ?? null;
  const report: LanguageReport = { language, packErrors: pack.errors.length, levels: [], published: 0, blocked: 0, held: [], demoRemoved: false };
  if (pack.words.length === 0) return report;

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
        const levelReport = await loadLevel(language, level, pack.names, adminId, batches);
        report.levels.push(levelReport);
        const added = Object.entries(levelReport.added).map(([kind, n]) => `${n} ${kind}`).join(", ");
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

/** What a pack is built and loaded with besides its own files: the code and data, not the screens (DECISIONS.md 3 Dec 2026). */
const PACK_CODE = ["src", "data", "prisma/schema.prisma", "package-lock.json"];
/** Code that never builds or loads a pack: pages, components, interface text and the generated database client. */
const NOT_PACK_CODE = ["src/app", "src/components", "src/i18n", "src/generated"];

/**
 * What a language's pack is built from at a server start: the code and data that build and load it, the pack's files
 * and the two settings the build reads. A deploy that changes only screens keeps it, so the start does not build every
 * pack again for minutes and hundreds of megabytes (DECISIONS.md 3 Dec 2026). Null outside a built app, so a
 * developer's `npm run content:load` always builds the pack.
 */
export function packFingerprint(language: LanguageCode, levels: unknown, tenses: unknown, root = process.cwd()): string | null {
  if (!existsSync(join(root, ".next", "BUILD_ID"))) return null;
  const hash = createHash("sha256").update(`${PACK_VERSION}\n${language}\n${JSON.stringify(levels)}\n${JSON.stringify(tenses)}\n`);
  const skip = NOT_PACK_CODE.map((part) => join(root, part));
  for (const part of PACK_CODE) {
    const path = join(root, part);
    if (!existsSync(path)) continue;
    const files = statSync(path).isDirectory() ? filesUnder(path).filter((file) => !skip.some((dir) => file.startsWith(dir + sep))) : [path];
    for (const file of files) hash.update(`${relative(root, file)}\n`).update(readFileSync(file));
  }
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
  options: { languages?: LanguageCode[]; adminId?: number | null; log?: (line: string) => void; skipUnchanged?: boolean; contentRoot?: string } = {},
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
        report = { language, packErrors: 0, levels: [], published: 0, blocked: 0, held: [], demoRemoved: false, unchanged: true };
      } else {
        const pack = buildPack(language, { levels, tenses, contentRoot: options.contentRoot });
        if (pack.errors.length > 0) options.log?.(`${language}: the pack has ${pack.errors.length} errors (npm run content:check); what is clean is loaded`);
        report = await loadPack(pack, options);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      options.log?.(`${language}: the load stopped (${message}); what was loaded stays, and the next start goes on from there`);
      const code = await logError(`job content-load ${language}`, error);
      report = { language, packErrors: 0, levels: [], published: 0, blocked: 0, held: [], demoRemoved: false, failed: `${code}: ${message}` };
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
    const clean = !report.unchanged && !report.failed && report.levels.every((level) => level.rejected.length === 0 && level.skipped.length === 0);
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
  if (!release) return;
  report.release = await applyRelease(report.language, release, levels, options.adminId ?? null);
  const { opened, closed, live, problems } = report.release;
  if (opened.length) options.log?.(`${report.language}: opened ${opened.join(", ")}`);
  if (closed.length) options.log?.(`${report.language}: closed ${closed.join(", ")}`);
  if (live) options.log?.(`${report.language}: ${live.to ? "shown in the app" : "hidden from the app"}`);
  for (const problem of problems) options.log?.(`${report.language}: ${problem.split("\n")[0]}`);
}
