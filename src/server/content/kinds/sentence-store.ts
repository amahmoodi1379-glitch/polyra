import { createHash } from "node:crypto";
import { Prisma, type ImportBatch, type SentenceTarget } from "@/generated/prisma/client";
import { checkTokens, fold, type MappedRow, type TokenProblem } from "@/engine/tokens";
import type { Token } from "@/schemas/common";
import { levelRank } from "../languages";
import { changes, logChange, plain, same } from "../library/log";
import { afterSentenceChange, targetColumns, wordColumns } from "../sentence-change";
import { topLevel } from "../sentence-level";
import { refreshDifficulty } from "../text-difficulty";
import { problem, type Problem } from "../problems";
import type { Flag, RoundResult } from "../report";
import type { LoadedVocabulary } from "../vocabulary";
import { trace } from "./shared";
import type { Tx } from "./types";

/**
 * Sentences and fill-in targets as every importer stores them (PRD §14.1, §14.2): the word mapping
 * check, one sentence per text (PRD §14.9), and the blank rules of a target (PRD §13.3).
 */

const MAX_SENTENCE = 200;
const MAX_OPTION = 80;
const OUT_OF_LIST_SHARE = 0.1;

export type SentenceInput = { text: string; tts_text: string | null; translation_fa: string; tokens: Token[] };

export type TargetInput = {
  marked_text: string;
  blanks: 1 | 2;
  accepted: (string | string[])[];
  distractors: (string | string[])[];
  hint: string | null;
  accepted_full: string[] | null;
};

/** Same sentence = same text after tidying spaces, apostrophes and case (PRD §14.9). */
export function sentenceHash(text: string) {
  const clean = fold(text).replace(/\s+/g, " ").trim();
  return createHash("sha256").update(clean).digest("hex");
}

const blankPattern = /\{\{(.*?)\}\}/g;
const isStrings = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === "string");
export const tidy = (text: string) => text.normalize("NFC").replace(/[’ʼ]/g, "'").replace(/\s+/g, " ").trim();

function tokenProblem(item: TokenProblem): Problem {
  switch (item.type) {
    case "not_found":
      return problem("tokenNotFound", { surface: item.surface });
    case "uncovered":
      return problem("tokenUncovered", { piece: item.piece });
    case "name_not_capital":
      return problem("nameNotCapital", { surface: item.surface });
    case "number_without_digit":
      return problem("numberWithoutDigit", { surface: item.surface });
  }
}

/** The word mapping of one sentence (PRD §14.1): its rows, or why it cannot be stored. */
export function mapSentence(sentence: Pick<SentenceInput, "text" | "tokens">, vocabulary: LoadedVocabulary) {
  const mapping = checkTokens(sentence.text, sentence.tokens, vocabulary);
  return mapping.ok ? { rows: mapping.rows, problems: [] as Problem[] } : { rows: null, problems: mapping.problems.map(tokenProblem) };
}

/** Blank rules of one target (PRD §13.3 "هدف جمله"). */
export function checkTarget(target: TargetInput, text: string, path: string): Problem[] {
  const problems: Problem[] = [];
  const at = (name: string) => (path ? `${path}.${name}` : name);
  const blanks = [...target.marked_text.matchAll(blankPattern)].map((match) => match[1].trim());
  if (blanks.length !== target.blanks) {
    problems.push(problem("blanksCount", { field: at("marked_text"), found: blanks.length, expected: target.blanks }));
    return problems;
  }
  if (tidy(target.marked_text.replace(blankPattern, "$1")) !== tidy(text)) {
    problems.push(problem("markedTextMismatch", { field: at("marked_text") }));
  }
  // One blank: flat lists. Two blanks: a list per blank.
  const acceptedPerBlank = target.blanks === 1 ? [target.accepted] : target.accepted;
  const distractorsPerBlank = target.blanks === 1 ? [target.distractors] : target.distractors;
  blanks.forEach((blank, index) => {
    const accepted = acceptedPerBlank[index];
    const distractors = distractorsPerBlank[index];
    const suffix = target.blanks === 1 ? "" : `[${index}]`;
    if (!isStrings(accepted)) {
      problems.push(problem("wrongType", { field: at(`accepted${suffix}`) }));
      return;
    }
    if (!isStrings(distractors)) {
      problems.push(problem("wrongType", { field: at(`distractors${suffix}`) }));
      return;
    }
    const acceptedSet = new Set(accepted.map((value) => fold(value.trim())));
    if (!acceptedSet.has(fold(blank))) problems.push(problem("blankNotAccepted", { text: blank, field: at(`accepted${suffix}`) }));
    if (distractors.length !== 3) problems.push(problem("distractorsCount", { field: at(`distractors${suffix}`) }));
    const folded = distractors.map((value) => fold(value.trim()));
    if (new Set(folded).size !== folded.length) problems.push(problem("distractorsRepeat", { field: at(`distractors${suffix}`) }));
    for (const [k, value] of folded.entries()) {
      if (acceptedSet.has(value)) problems.push(problem("distractorAccepted", { value: distractors[k], field: at(`distractors${suffix}`) }));
    }
  });
  return problems;
}

/**
 * A word target's blank holds that word (PRD §6.4): some piece of the sentence mapped to the word lies
 * inside a blank, so "manger" cannot be practised with the blank on "pomme".
 */
export function blankHoldsWord(markedText: string, text: string, rows: MappedRow[], wordId: number): boolean {
  const blanks = [...markedText.matchAll(blankPattern)].map((match) => fold(match[1]));
  return rows.some((row) => row.word_id === wordId && row.spans.some(([start, end]) => blanks.some((blank) => blank.includes(fold(text.slice(start, end))))));
}

/**
 * Length warnings for every kind (PRD §13.3 "همه"): a sentence over 200 characters, an option over 80;
 * at most one warning of each per item.
 */
export function lengthFlags(label: string, { sentences = [], options = [], optionField = "distractors" }: { sentences?: string[]; options?: string[]; optionField?: string }): Flag[] {
  const flags: Flag[] = [];
  if (sentences.some((text) => text.length > MAX_SENTENCE)) flags.push({ label, problem: problem("tooLong", { field: "text", max: MAX_SENTENCE }) });
  if (options.some((option) => option.length > MAX_OPTION)) flags.push({ label, problem: problem("tooLong", { field: optionField, max: MAX_OPTION }) });
  return flags;
}

/** The answers and wrong options of these targets: the options a learner chooses from. */
export const targetOptions = (targets: TargetInput[]) => targets.flatMap((target) => [...target.accepted, ...target.distractors].flat());

/** A content pack's sync (`ImportMode`) as the sentence store sees it, with who the change log names. */
export type StoreMode = { sync?: boolean; by?: number | null };

/**
 * Stores a sentence whose mapping passed, or finds the same sentence already stored (it is never made
 * twice, PRD §14.9). Candidates and suspects are counted in the round; words above the batch level
 * or outside the list give a warning. A content pack's sync writes the sentence it finds as the file
 * has it now (`syncSentence`); within one answer the first one wins.
 */
export async function storeSentence(
  tx: Tx,
  batch: ImportBatch,
  input: { sentence: SentenceInput; rows: MappedRow[]; vocabulary: LoadedVocabulary; level: string; label: string },
  round: RoundResult,
  seenInAnswer: Map<string, number>,
  mode: StoreMode = {},
): Promise<{ id: number; isNew: boolean }> {
  const { sentence, rows, vocabulary, level, label } = input;
  const language = batch.language;
  const hash = sentenceHash(sentence.text);
  const seen = seenInAnswer.get(hash);
  const existingId = seen ?? (await tx.sentence.findUnique({ where: { language_text_hash: { language, text_hash: hash } }, select: { id: true } }))?.id;
  if (existingId) {
    seenInAnswer.set(hash, existingId);
    if (mode.sync && seen === undefined) await syncSentence(tx, batch, existingId, input, round, mode.by ?? null);
    return { id: existingId, isNew: false };
  }

  const wordRows = rows.filter((row) => row.kind === "word");
  const outside = wordRows.filter((row) => {
    const word = row.word_id ? vocabulary.byId(row.word_id) : undefined;
    return !word || levelRank(word.level) > levelRank(level);
  }).length;
  if (wordRows.length > 0 && outside / wordRows.length >= OUT_OF_LIST_SHARE) {
    round.warnings.push({ label, problem: problem("outOfList", { share: Math.round((100 * outside) / wordRows.length) }) });
  }
  const created = await tx.sentence.create({
    data: {
      language,
      text: sentence.text,
      tts_text: sentence.tts_text,
      translation_fa: sentence.translation_fa,
      text_hash: hash,
      // Before any of its words is in the list, a sentence has the level it was made for.
      level: topLevel(wordRows.map((row) => (row.word_id ? vocabulary.byId(row.word_id)?.level : null))) ?? level,
      ...trace(batch),
      words: {
        create: rows.map((row) => ({
          position: row.position,
          kind: row.kind,
          word_id: row.word_id,
          surface: row.surface,
          spans: row.spans,
          meaning_fa_ctx: row.meaning_fa_ctx,
          suspect: row.suspect,
          code_given: row.code_given,
          candidate_reason: row.candidate_reason,
        })),
      },
    },
  });
  round.candidates += rows.filter((row) => row.candidate_reason).length;
  round.suspects += rows.filter((row) => row.suspect).length;
  seenInAnswer.set(hash, created.id);
  return { id: created.id, isNew: true };
}

/**
 * A content pack's sync of a sentence that is already stored: its text (a change of case or spaces), spoken form,
 * translation and word mapping become the file's, with the editor's log and what follows a change (its audio, its
 * texts, the difficulty). Names the loader settled stay settled. One set aside before comes back as a draft.
 */
async function syncSentence(
  tx: Tx,
  batch: ImportBatch,
  id: number,
  input: { sentence: SentenceInput; rows: MappedRow[]; vocabulary: LoadedVocabulary },
  round: RoundResult,
  by: number | null,
) {
  const { sentence, vocabulary } = input;
  const row = await tx.sentence.findUniqueOrThrow({ where: { id }, include: { words: { orderBy: { position: "asc" } } } });
  // A name that is also a word comes as a candidate each time; the loader settled it as a name once (settleNames).
  const rows = input.rows.map((item): MappedRow => {
    const old = row.words.find((word) => word.position === item.position);
    const settled = item.candidate_reason === "name_matches_word" && old?.kind === "name" && old.surface === item.surface;
    return settled ? { ...item, kind: "name", word_id: null, candidate_reason: null, suspect: false } : item;
  });
  const words = rows.filter((item) => item.kind === "word");
  const data = {
    text: sentence.text,
    tts_text: sentence.tts_text,
    translation_fa: sentence.translation_fa,
    level: topLevel(words.map((item) => (item.word_id ? vocabulary.byId(item.word_id)?.level : null))) ?? row.level,
    ...(row.status === "retired" ? { status: "draft" as const } : {}),
  };
  const oldWords = row.words.map(wordColumns);
  const newWords = rows.map((item) => wordColumns(item));
  const wordsChanged = !same(oldWords, newWords);
  const diff = changes(row, data);
  if (!diff && !wordsChanged) return;
  await logChange(tx, by, {
    action: "batch",
    entity: "sentence",
    entityId: id,
    before: { ...diff?.before, ...(wordsChanged ? { sentence_word: plain(oldWords) } : {}) },
    after: { ...diff?.after, ...(wordsChanged ? { sentence_word: plain(newWords) } : {}) },
  });
  await tx.sentence.update({ where: { id }, data: { ...data, ...trace(batch) } });
  if (wordsChanged) {
    await tx.sentenceWord.deleteMany({ where: { sentence_id: id } });
    await tx.sentenceWord.createMany({ data: rows.map((item) => ({ sentence_id: id, ...wordColumns(item) }) as Prisma.SentenceWordCreateManyInput) });
    round.candidates += rows.filter((item) => item.candidate_reason).length;
    round.suspects += rows.filter((item) => item.suspect).length;
  }
  const textChanged = data.text !== row.text;
  await afterSentenceChange(tx, by, row, { textChanged, ttsChanged: data.tts_text !== row.tts_text });
  if (wordsChanged || textChanged) await refreshDifficulty(tx, { sentenceIds: [id] });
  round.updated++;
}

/**
 * A content pack's sync of a target that is already there (the same blank for the same word or unit): its answers,
 * wrong options and hint become the file's; one set aside before comes back as a draft, which the loader approves.
 */
async function syncTarget(tx: Tx, batch: ImportBatch, old: SentenceTarget, target: TargetInput, by: number | null) {
  const next = {
    marked_text: target.marked_text,
    accepted: target.accepted,
    distractors: target.distractors,
    hint: target.hint,
    accepted_full: target.accepted_full ?? null,
    status: old.status === "retired" ? ("draft" as const) : old.status,
  };
  const before = targetColumns(old);
  if (same(before, { ...before, ...next })) return;
  await logChange(tx, by, {
    action: "batch",
    entity: "sentence",
    entityId: old.sentence_id,
    before: { sentence_target: [before] },
    after: { sentence_target: [{ ...before, ...next }] },
  });
  await tx.sentenceTarget.update({
    where: { id: old.id },
    data: {
      ...next,
      accepted: next.accepted as Prisma.InputJsonValue,
      distractors: next.distractors as Prisma.InputJsonValue,
      accepted_full: (next.accepted_full ?? Prisma.DbNull) as Prisma.InputJsonValue,
      ...trace(batch),
    },
  });
}

/**
 * Sets these targets aside (a content pack's sync: the file no longer has them), one log row per sentence. A target
 * comes back when its file has it again (`syncTarget`).
 */
export async function setAsideTargets(tx: Tx, by: number | null, ids: number[]) {
  if (ids.length === 0) return;
  const rows = await tx.sentenceTarget.findMany({ where: { id: { in: ids }, status: { not: "retired" } }, orderBy: { id: "asc" } });
  for (const sentenceId of new Set(rows.map((row) => row.sentence_id))) {
    const mine = rows.filter((row) => row.sentence_id === sentenceId).map(targetColumns);
    await logChange(tx, by, {
      action: "batch",
      entity: "sentence",
      entityId: sentenceId,
      before: { sentence_target: mine },
      after: { sentence_target: mine.map((row) => ({ ...row, status: "retired" })) },
    });
  }
  await tx.sentenceTarget.updateMany({ where: { id: { in: rows.map((row) => row.id) } }, data: { status: "retired" } });
}

/**
 * Adds the targets a sentence does not have yet; the same blank for the same target is kept once. A content pack's
 * sync also writes the targets it finds (`syncTarget`); `kept` gets the id of every target the answer names.
 */
export async function addTargets(
  tx: Tx,
  batch: ImportBatch,
  sentenceId: number,
  targets: { type: "word" | "grammar"; id: number; target: TargetInput }[],
  mode: StoreMode & { kept?: number[] } = {},
) {
  const present = await tx.sentenceTarget.findMany({ where: { sentence_id: sentenceId } });
  const has = new Map(present.map((row) => [`${row.target_type}|${row.target_id}|${tidy(row.marked_text)}`, row]));
  let added = 0;
  for (const { type, id, target } of targets) {
    const key = `${type}|${id}|${tidy(target.marked_text)}`;
    const old = has.get(key);
    if (old) {
      if (mode.sync) await syncTarget(tx, batch, old, target, mode.by ?? null);
      mode.kept?.push(old.id);
      continue;
    }
    added++;
    const created = await tx.sentenceTarget.create({
      data: {
        language: batch.language,
        sentence_id: sentenceId,
        target_type: type,
        target_id: id,
        marked_text: target.marked_text,
        blanks: target.blanks,
        accepted: target.accepted as Prisma.InputJsonValue,
        distractors: target.distractors as Prisma.InputJsonValue,
        hint: target.hint,
        accepted_full: (target.accepted_full ?? undefined) as Prisma.InputJsonValue | undefined,
        ...trace(batch),
      },
    });
    has.set(key, created);
    mode.kept?.push(created.id);
  }
  return added;
}
