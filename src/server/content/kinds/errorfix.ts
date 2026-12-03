import type { Prisma } from "@/generated/prisma/client";
import { fold } from "@/engine/tokens";
import { t } from "@/i18n";
import { errorfixRecord } from "@/schemas/speaking";
import { db } from "@/server/db";
import { checkMarks, correctedText, marksOf } from "../production-rules";
import { problem, zodProblems, type Problem } from "../problems";
import { emptyRound } from "../report";
import { loadVocabulary } from "../vocabulary";
import { importOnto } from "./hand-edits";
import { allowedWords } from "./allowed";
import { mapSentence, tidy } from "./sentence-store";
import { batchSize, example, labelOf, languageValues, lines, params, trace } from "./shared";
import { nextLevel, openParams, unitLines, type LevelNext } from "./targets";
import type { ContentKind } from "./types";

type ErrorfixParams = { level: string; count: number };

export { checkMarks, correctedText, marksOf } from "../production-rules";

async function errorfixCounts(language: string) {
  const [made, open] = await Promise.all([
    db.errorfixItem.groupBy({ by: ["level"], where: { language, status: { not: "retired" } }, _count: true }),
    openParams<ErrorfixParams>(language, "P_E"),
  ]);
  const counts = new Map(made.map((row) => [row.level, row._count]));
  for (const { level, count } of open) {
    if (level && count) counts.set(level, (counts.get(level) ?? 0) + count);
  }
  return counts;
}

/** The next find-the-mistake batch (PRD §8b.7: B1 and B2), or what it waits for. */
export async function nextErrorfix(language: string, wanted?: string, chosen?: number): Promise<LevelNext> {
  return nextLevel(language, "errorfix", await errorfixCounts(language), { wanted, size: await batchSize("P-E", 5, chosen), exact: chosen !== undefined });
}

/**
 * P-E (PRD §14.6, §8b.5): short texts with two or three real mistakes of Persian speakers. The word
 * mapping is of the corrected text; the same corrected text is never stored twice (PRD §14.9).
 */
export const errorfix: ContentKind = {
  kind: "P_E",
  template: "P-E.md",
  rootKey: "items",

  async plan(language, options) {
    const next = await nextErrorfix(language, options.level, options.size);
    if (next.state === "done") return { nothing: t("admin.create.nothing.errorfix") };
    if (next.state === "needsUnits") return { nothing: t("admin.create.kinds.errorfix.needsUnits", { level: next.level }) };
    if (next.state === "needsWords") return { nothing: t("admin.create.kinds.errorfix.needsWords", { level: next.level }) };
    const { level, size } = next;
    return {
      params: { level, count: size } satisfies ErrorfixParams,
      values: {
        ...languageValues(language),
        level,
        count: String(size),
        units: lines(await unitLines(language, level)),
        allowed: await allowedWords(language, { level }),
        example: example("P-E", language),
      },
      summary: [t("admin.create.summary.errorfix", { count: size, level })],
      level,
    };
  },

  async importRecords(tx, batch, records, _parts, by, mode) {
    const round = emptyRound();
    const language = batch.language;
    const { level } = params<ErrorfixParams>(batch);
    const vocabulary = await loadVocabulary(tx, language);
    const units = new Set((await tx.grammarUnit.findMany({ where: { language }, select: { unit_code: true } })).map((unit) => unit.unit_code));
    const key = (text: string) => fold(tidy(text));
    // The same corrected sentence is one item; a pack's sync writes the file's version onto it.
    const stored = new Map((await tx.errorfixItem.findMany({ where: { language } })).map((row) => [key(correctedText(row.marked_text)), row]));

    for (const [index, record] of records.entries()) {
      const label = labelOf(record, ["marked_text"], index);
      const parsed = errorfixRecord.safeParse(record, { reportInput: true });
      if (!parsed.success) {
        round.rejected.push({ label, record, problems: zodProblems(parsed.error) });
        continue;
      }
      const item = parsed.data;
      const problems: Problem[] = [];
      if (item.level !== level) problems.push(problem("levelMismatch", { value: item.level, level }));
      const marks = marksOf(item.marked_text);
      problems.push(...checkMarks(item.marked_text, item.errors.length));
      const unknown = item.unit_codes.filter((code) => !units.has(code));
      for (const code of unknown) problems.push(problem("unitUnknown", { code }));
      const text = correctedText(item.marked_text);
      const mapped = mapSentence({ text, tokens: item.tokens }, vocabulary);
      problems.push(...mapped.problems);
      if (problems.length > 0 || !mapped.rows) {
        round.rejected.push({ label, record, problems });
        continue;
      }

      const data = {
        level,
        marked_text: item.marked_text,
        translation_fa: item.translation_fa,
        unit_codes: item.unit_codes,
        errors: marks.map((mark, k) => ({ ...mark, why_fa: item.errors[k].why_fa })) as Prisma.InputJsonValue,
        tokens: mapped.rows as unknown as Prisma.InputJsonValue,
        ...trace(batch),
      };
      const existing = stored.get(key(text));
      if (existing) {
        if (!mode?.sync) {
          round.skipped++;
          continue;
        }
        const ref = { type: "errorfix_item" as const, id: existing.id };
        const back = existing.status === "retired" ? { status: "draft" as const } : {};
        const { data: write, changed } = await importOnto(tx, { by, round, label: text, ref, sync: true }, existing, { ...data, ...back });
        if (changed) {
          stored.set(key(text), await tx.errorfixItem.update({ where: { id: existing.id }, data: write }));
          round.updated++;
        } else round.skipped++;
        round.accepted.push({ label: text, entity: ref, record });
        continue;
      }
      const unknownWords = mapped.rows.filter((row) => row.kind === "word" && (!row.word_id || row.candidate_reason)).length;
      if (unknownWords > 0) round.warnings.push({ label: text, problem: problem("unknownWords", { count: unknownWords }) });
      const created = await tx.errorfixItem.create({ data: { language, ...data } });
      stored.set(key(text), created);
      round.added++;
      round.accepted.push({ label: text, entity: { type: "errorfix_item", id: created.id }, record });
    }
    return round;
  },
};
