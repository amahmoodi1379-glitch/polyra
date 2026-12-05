import type { Prisma } from "@/generated/prisma/client";
import { fold } from "@/engine/tokens";
import { t } from "@/i18n";
import { grammarTarget, transformRecord, translationRecord, unitRecord } from "@/schemas/grammar";
import { db } from "@/server/db";
import { appSetting } from "@/server/settings/read";
import { levelRank } from "../languages";
import { problem, zodProblems, type Problem } from "../problems";
import { dropUnusedSentences, moveItem } from "../library/status";
import { emptyRound, type RoundResult } from "../report";
import { loadVocabulary, type LoadedVocabulary } from "../vocabulary";
import { allowedWords } from "./allowed";
import { addTargets, checkTarget, lengthFlags, mapSentence, setAsideTargets, storeSentence, targetOptions, tidy, type SentenceInput } from "./sentence-store";
import { anyHandEdited, handEdits, importOnto } from "./hand-edits";
import { example, labelOf, languageValues, lines, params, trace } from "./shared";
import { openParams } from "./targets";
import type { ContentKind, Tx } from "./types";

type GrammarParams = { level: string; unit_id: number; unit_code: string };
type Counts = { targets: number; transforms: number; translations: number };

/** The first units of a language use only the first words (PRD §14.9). */
const FIRST_UNITS = 20;
const FIRST_WORDS = 150;

const editable = new Set(["draft", "needs_review"]);

type UnitRow = { id: number; unit_code: string; title_fa: string; scope_fa: string | null; level: string; order_no: number | null };

/** Units in teaching order: level first, then the order of the unit list. */
export async function unitsInOrder(language: string) {
  const units = await db.grammarUnit.findMany({
    where: { language, status: { not: "retired" } },
    select: { id: true, unit_code: true, title_fa: true, scope_fa: true, level: true, order_no: true, lesson_fa: true },
  });
  return units.sort((a, b) => levelRank(a.level) - levelRank(b.level) || (a.order_no ?? 1e9) - (b.order_no ?? 1e9) || a.id - b.id);
}

/** Units somebody already started a P-G batch for; the next batch skips them. */
async function unitsInProgress(language: string) {
  const open = await openParams<GrammarParams>(language, "P_G");
  return new Set(open.map((params) => params.unit_id).filter((id): id is number => typeof id === "number"));
}

/**
 * The words a grammar unit may use (PRD §14.9): for the first 20 units of a language the first 150
 * words of the teaching order plus the no_card words; after that every word of the unit's level and
 * below. Also used for short translations (P-TR).
 */
export async function grammarVocabulary(language: string, unit: Pick<UnitRow, "level">, index: number) {
  return allowedWords(language, index < FIRST_UNITS ? { first: FIRST_WORDS } : { level: unit.level });
}

/** The next grammar unit that has no lesson yet, in teaching order. */
export async function nextUnit(language: string, level?: string) {
  const levels = await appSetting<string[]>(`levels.${language}`);
  const units = await unitsInOrder(language);
  const busy = await unitsInProgress(language);
  const index = units.findIndex(
    (unit) => !unit.lesson_fa && !busy.has(unit.id) && levels.includes(unit.level) && (!level || unit.level === level),
  );
  if (index < 0) return null;
  const unit = units[index];
  const waiting = units.filter((row) => !row.lesson_fa && !busy.has(row.id) && row.level === unit.level).length;
  return { unit, index, before: units.slice(0, index), waiting };
}

/**
 * P-G (PRD §14.6): one whole grammar unit. The unit row comes from the unit list (P-U); this fills
 * its lesson and adds its targets, transforms and short translations. A second answer for the same
 * unit (the chatbot sends 20 targets at a time) only adds what is new.
 */
export const grammar: ContentKind = {
  kind: "P_G",
  template: "P-G.md",
  rootKey: "unit",
  parts: [{ key: "unit", single: true }, { key: "targets" }, { key: "transforms" }, { key: "translations" }],
  matches: (batch, answer) => sameUnit(batch, (answer.unit as { unit_code?: unknown } | null | undefined)?.unit_code),

  async plan(language, options) {
    const next = await nextUnit(language, options.level);
    if (!next) return { nothing: t("admin.create.nothing.grammar") };
    const { unit, index, before } = next;
    const counts = await appSetting<Counts>("prompt.grammar_counts");
    const lengths = await appSetting<Record<string, number>>("prompt.translation_length");

    return {
      params: { level: unit.level, unit_id: unit.id, unit_code: unit.unit_code } satisfies GrammarParams,
      values: {
        ...languageValues(language),
        level: unit.level,
        code: unit.unit_code,
        title: unit.title_fa,
        scope: unit.scope_fa ?? unit.title_fa,
        previous: lines(before.map((row) => row.title_fa)),
        allowed: await grammarVocabulary(language, unit, index),
        targets: String(counts.targets),
        transforms: String(counts.transforms),
        translations: String(counts.translations),
        length: String(lengths[unit.level] ?? 10),
        example: example("P-G", language),
      },
      summary: [t("admin.create.summary.grammar", { title: unit.title_fa, level: unit.level })],
      level: unit.level,
    };
  },

  async importRecords(tx, batch, records, parts, by, mode) {
    const round = emptyRound();
    const { unit_id } = params<GrammarParams>(batch);
    const unit = await tx.grammarUnit.findUnique({ where: { id: unit_id } });
    const vocabulary = await loadVocabulary(tx, batch.language);
    const seen = new Map<string, number>();
    const kept: Kept = { targets: [], transforms: [], translations: [] };

    for (const [index, record] of records.entries()) {
      const part = parts[index] ?? "targets";
      const reject = (label: string, problems: Problem[]) => round.rejected.push({ label, record, problems, part });
      if (!unit) {
        reject(labelOf(record, ["title_fa", "source", "prompt_fa"], index), [problem("unitGone")]);
        continue;
      }
      const context: Context = { tx, batch, by, unit, vocabulary, round, seen, reject, sync: mode?.sync, kept };
      if (part === "unit") await importUnit(context, record);
      else if (part === "transforms") await importTransform(context, record, index);
      else if (part === "translations") await importTranslation(context, record, index);
      else await importTarget(context, record, index);
    }
    // A pack's sync brings the whole unit: what it no longer has is set aside, unless part of it was refused.
    if (mode?.sync && unit && round.rejected.length === 0) await setAsideLeftovers(tx, batch.language, unit.id, kept, by);
    return round;
  },
};

/** The targets, transforms and short translations a unit's answer names (a content pack's sync). */
type Kept = { targets: number[]; transforms: number[]; translations: number[] };

/**
 * A content pack's sync: the unit's targets, transforms and short translations its file no longer has are retired, and
 * the sentences only those targets used go with them. They come back when the file has them again.
 */
async function setAsideLeftovers(tx: Tx, language: string, unitId: number, kept: Kept, by: number | null) {
  const live = { status: { not: "retired" as const } };
  const targets = await tx.sentenceTarget.findMany({
    where: { target_type: "grammar", target_id: unitId, id: { notIn: kept.targets }, ...live },
    select: { id: true, sentence_id: true },
  });
  await setAsideTargets(
    tx,
    by,
    targets.map((row) => row.id),
  );
  await dropUnusedSentences(tx, language, [...new Set(targets.map((row) => row.sentence_id))], { by });
  const select = { id: true, status: true, suspended: true } as const;
  for (const row of await tx.transformItem.findMany({ where: { grammar_unit_id: unitId, id: { notIn: kept.transforms }, ...live }, select })) {
    await moveItem(tx, "transforms", row, { status: "retired" }, by, "batch");
  }
  for (const row of await tx.translateItem.findMany({ where: { grammar_unit_id: unitId, id: { notIn: kept.translations }, ...live }, select })) {
    await moveItem(tx, "translations", row, { status: "retired" }, by, "batch");
  }
}

/** An answer names its unit by unit_code; a fix answer may leave it out. */
export function sameUnit(batch: Parameters<ContentKind["importRecords"]>[1], code: unknown) {
  return code === undefined || code === null || (typeof code === "string" && code.trim() === params<GrammarParams>(batch).unit_code);
}

type Context = {
  tx: Tx;
  batch: Parameters<ContentKind["importRecords"]>[1];
  by: number | null;
  unit: { id: number; unit_code: string; level: string; status: string };
  vocabulary: LoadedVocabulary;
  round: RoundResult;
  seen: Map<string, number>;
  reject: (label: string, problems: Problem[]) => void;
  /** A content pack's sync (`ImportMode`), and what the answer names (to set the rest aside). */
  sync?: boolean;
  kept?: Kept;
};

/** Checks the word mapping of every sentence first, so nothing is stored for a rejected record. */
function mapAll(sentences: SentenceInput[], vocabulary: LoadedVocabulary) {
  const problems: Problem[] = [];
  const rows = sentences.map((sentence) => {
    const mapped = mapSentence(sentence, vocabulary);
    problems.push(...mapped.problems);
    return mapped.rows;
  });
  return { rows, problems };
}

async function importUnit({ tx, batch, by, unit, vocabulary, round, seen, reject, sync }: Context, record: unknown) {
  const label = labelOf(record, ["title_fa", "unit_code"], 0);
  const parsed = unitRecord.safeParse(record, { reportInput: true });
  if (!parsed.success) return reject(label, zodProblems(parsed.error, "unit"));
  const data = parsed.data;
  const problems: Problem[] = [];
  if (data.level !== unit.level) problems.push(problem("levelMismatch", { value: data.level, level: unit.level }));
  if (!sync && !editable.has(unit.status)) problems.push(problem("locked", { code: unit.unit_code }));
  const mapped = mapAll(data.example_sentences, vocabulary);
  problems.push(...mapped.problems);
  if (problems.length > 0) return reject(label, problems);

  // What the admin changed by hand stays (DECISIONS.md); example sentences edited by hand keep the unit's examples.
  const current = await tx.grammarUnit.findUniqueOrThrow({ where: { id: unit.id } });
  const edited = sync ? undefined : (await handEdits(tx, "grammar_unit", [unit.id])).get(unit.id);
  const examplesHeld = !sync && (Boolean(edited?.has("example_sentence_ids")) || (await anyHandEdited(tx, "sentence", current.example_sentence_ids)));
  const kept: string[] = [];
  let examples: { example_sentence_ids?: number[] } = {};
  if (examplesHeld) {
    const stored = await tx.sentence.findMany({ where: { id: { in: current.example_sentence_ids } }, select: { id: true, text: true } });
    const texts = current.example_sentence_ids.map((id) => stored.find((row) => row.id === id)?.text);
    if (texts.join("\n") !== data.example_sentences.map((sentence) => sentence.text).join("\n")) kept.push("example_sentences");
  } else {
    const exampleIds: number[] = [];
    for (const [k, sentence] of data.example_sentences.entries()) {
      const stored = await storeSentence(tx, batch, { sentence, rows: mapped.rows[k]!, vocabulary, level: unit.level, label }, round, seen, { sync, by });
      exampleIds.push(stored.id);
    }
    examples = { example_sentence_ids: exampleIds };
  }
  const fields = {
    lesson_fa: data.lesson_fa,
    build_table: (data.build_table ?? undefined) as Prisma.InputJsonValue | undefined,
    ...examples,
    rule_line_fa: data.rule_line_fa,
    common_mistake_fa: data.common_mistake_fa,
    category_sets: (data.category_sets ?? undefined) as Prisma.InputJsonValue | undefined,
    ...(data.can_do_fa ? { can_do_fa: data.can_do_fa } : {}),
    ...trace(batch),
  };
  const ref = { type: "grammar_unit" as const, id: unit.id };
  const { data: write, changed } = await importOnto(
    tx,
    { by, round, label: data.title_fa, ref, edited, kept, names: { example_sentence_ids: "example_sentences" }, sync },
    current,
    fields,
  );
  if (changed) {
    await tx.grammarUnit.update({ where: { id: unit.id }, data: write });
    // Examples the unit no longer uses, and nothing else does, go with the old ones.
    const old = current.example_sentence_ids.filter((id) => !write.example_sentence_ids?.includes(id));
    if (write.example_sentence_ids) await dropUnusedSentences(tx, batch.language, old, sync ? { by } : undefined);
    round.updated++;
  } else round.skipped++;
  round.accepted.push({ label: data.title_fa, entity: ref, record, part: "unit" });
}

async function importTarget({ tx, batch, by, unit, vocabulary, round, seen, reject, sync, kept }: Context, record: unknown, index: number) {
  const label = labelOf((record as { sentence?: unknown } | null)?.sentence, ["text"], index);
  const parsed = grammarTarget.safeParse(record, { reportInput: true });
  if (!parsed.success) return reject(label, zodProblems(parsed.error));
  const target = parsed.data;
  const mapped = mapSentence(target.sentence, vocabulary);
  const problems = [...mapped.problems, ...checkTarget(target, target.sentence.text, "")];
  if (problems.length > 0 || !mapped.rows) return reject(label, problems);
  round.warnings.push(...lengthFlags(label, { sentences: [target.sentence.text], options: targetOptions([target]) }));

  const stored = await storeSentence(tx, batch, { sentence: target.sentence, rows: mapped.rows, vocabulary, level: unit.level, label }, round, seen, {
    sync,
    by,
  });
  const added = await addTargets(tx, batch, stored.id, [{ type: "grammar", id: unit.id, target }], { sync, by, kept: kept?.targets });
  if (added > 0) round.added++;
  else round.skipped++;
  round.accepted.push({ label: target.sentence.text, entity: { type: "sentence", id: stored.id }, record, part: "targets" });
}

const distinct = (values: string[]) => new Set(values.map((value) => fold(tidy(value)))).size === values.length;

async function importTransform({ tx, batch, by, unit, round, reject, sync, kept }: Context, record: unknown, index: number) {
  const label = labelOf(record, ["source", "instruction_fa"], index);
  const parsed = transformRecord.safeParse(record, { reportInput: true });
  if (!parsed.success) return reject(label, zodProblems(parsed.error));
  const item = parsed.data;
  if (!distinct(item.accepted_outputs)) return reject(label, [problem("listRepeat", { field: "accepted_outputs" })]);

  const same = await tx.transformItem.findFirst({
    where: { grammar_unit_id: unit.id, source_sentence: item.source, instruction_fa: item.instruction_fa },
  });
  if (same) {
    const ref = { type: "transform_item" as const, id: same.id };
    if (sync)
      await syncItem({ tx, by, round, label, ref, current: same, data: { accepted_outputs: item.accepted_outputs, ...trace(batch) } }, (data) =>
        tx.transformItem.update({ where: { id: same.id }, data }),
      );
    else round.skipped++;
    kept?.transforms.push(same.id);
    round.accepted.push({ label, entity: ref, record, part: "transforms" });
    return;
  }
  const created = await tx.transformItem.create({
    data: {
      language: batch.language,
      grammar_unit_id: unit.id,
      instruction_fa: item.instruction_fa,
      source_sentence: item.source,
      accepted_outputs: item.accepted_outputs,
      ...trace(batch),
    },
  });
  round.added++;
  kept?.transforms.push(created.id);
  round.accepted.push({ label, entity: { type: "transform_item", id: created.id }, record, part: "transforms" });
}

/**
 * A content pack's sync of a transform or short translation that is already there: the file's answers (and words) are
 * written onto it and logged; one set aside before comes back as a draft, which the loader approves.
 */
async function syncItem<T extends { status: string }>(
  item: {
    tx: Tx;
    by: number | null;
    round: RoundResult;
    label: string;
    ref: { type: "transform_item" | "translate_item"; id: number };
    current: T;
    data: Record<string, unknown>;
  },
  update: (data: Prisma.TransformItemUpdateInput & Prisma.TranslateItemUpdateInput) => Promise<unknown>,
) {
  const { tx, by, round, label, ref, current } = item;
  const data = { ...item.data, ...(current.status === "retired" ? { status: "draft" } : {}) };
  const { data: write, changed } = await importOnto(tx, { by, round, label, ref, sync: true }, current as unknown as Record<string, unknown>, data);
  if (changed) {
    await update(write as Prisma.TransformItemUpdateInput & Prisma.TranslateItemUpdateInput);
    round.updated++;
  } else round.skipped++;
}

/** A short translation (PRD §8b.3); also imported on its own by P-TR. */
export async function importTranslation({ tx, batch, by, unit, vocabulary, round, reject, sync, kept }: Context, record: unknown, index: number) {
  const label = labelOf(record, ["prompt_fa"], index);
  const parsed = translationRecord.safeParse(record, { reportInput: true });
  if (!parsed.success) return reject(label, zodProblems(parsed.error));
  const item = parsed.data;
  const problems: Problem[] = [];
  if (!distinct(item.accepted_outputs)) problems.push(problem("listRepeat", { field: "accepted_outputs" }));
  const mapped = mapSentence({ text: item.accepted_outputs[0], tokens: item.tokens }, vocabulary);
  problems.push(...mapped.problems);
  if (problems.length > 0 || !mapped.rows) return reject(label, problems);

  // One short translation per Persian sentence in a unit (PRD §14.9).
  const same = await tx.translateItem.findFirst({ where: { grammar_unit_id: unit.id, prompt_fa: item.prompt_fa } });
  if (same) {
    const ref = { type: "translate_item" as const, id: same.id };
    const data = { accepted_outputs: item.accepted_outputs, tokens: mapped.rows as unknown as Prisma.InputJsonValue, ...trace(batch) };
    if (sync) await syncItem({ tx, by, round, label, ref, current: same, data }, (write) => tx.translateItem.update({ where: { id: same.id }, data: write }));
    else round.skipped++;
    kept?.translations.push(same.id);
    round.accepted.push({ label, entity: ref, record, part: "translations" });
    return;
  }
  const unknown = mapped.rows.filter((row) => row.kind === "word" && (!row.word_id || row.candidate_reason)).length;
  if (unknown > 0) round.warnings.push({ label, problem: problem("unknownWords", { count: unknown }) });
  round.warnings.push(...lengthFlags(label, { sentences: item.accepted_outputs }));
  const created = await tx.translateItem.create({
    data: {
      language: batch.language,
      grammar_unit_id: unit.id,
      prompt_fa: item.prompt_fa,
      accepted_outputs: item.accepted_outputs,
      tokens: mapped.rows as unknown as Prisma.InputJsonValue,
      ...trace(batch),
    },
  });
  round.added++;
  kept?.translations.push(created.id);
  round.accepted.push({ label, entity: { type: "translate_item", id: created.id }, record, part: "translations" });
}

export type { Context as GrammarContext };
