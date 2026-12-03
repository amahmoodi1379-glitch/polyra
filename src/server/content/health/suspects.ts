import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { itemTitles } from "@/server/reports/list";

/**
 * «سلامت محتوا» from learners' answers (PRD §13.11): items whose answers at one step are mostly wrong or
 * mostly «نمی‌دانم», and texts whose first attempt is far too hard or too easy for their place in the order.
 */

/** At least this many answers at one step before an item is judged. */
export const SUSPECT_MIN = 30;
/** Accuracy below this, or «نمی‌دانم» above it, makes an item suspect. */
export const SUSPECT_SHARE = 0.4;
/** A text's mean first-attempt score outside these is flagged. */
export const TEXT_LOW = 0.4;
export const TEXT_HIGH = 0.95;
/** First attempts a text needs before its mean says anything. */
export const TEXT_MIN = 10;

export type SuspectRow = { type: string; id: number; step: number; n: number; ok: number; idk: number; title: string | null };
export type TextRow = { id: number; title: string; level: string; track: "listening" | "reading"; n: number; mean: number };

const learnersOnly = Prisma.sql`AND r.user_id IN (SELECT id FROM "user" WHERE NOT is_tester AND NOT is_admin)`;

export async function suspectItems(language: string, testers = false): Promise<SuspectRow[]> {
  const rows = await db.$queryRaw<{ type: string; id: number; step: number; n: bigint; ok: bigint; idk: bigint }[]>`
    SELECT r.item_type AS type, r.item_id AS id, COALESCE(r.step_before, 0)::int AS step, COUNT(*) AS n,
      COUNT(*) FILTER (WHERE r.result IN ('correct', 'near')) AS ok, COUNT(*) FILTER (WHERE r.result = 'idk') AS idk
    FROM "review_log" r
    WHERE r.language = ${language} AND r.item_type IN ('word', 'grammar_unit', 'conjugation') AND r.item_id IS NOT NULL
      AND r.kind IN ('review', 'followup', 'practice') AND r.result IN ('correct', 'near', 'wrong', 'idk') ${testers ? Prisma.empty : learnersOnly}
    GROUP BY 1, 2, 3
    HAVING COUNT(*) >= ${SUSPECT_MIN}
      AND (COUNT(*) FILTER (WHERE r.result IN ('correct', 'near')) < ${SUSPECT_SHARE}::float8 * COUNT(*) OR COUNT(*) FILTER (WHERE r.result = 'idk') > ${SUSPECT_SHARE}::float8 * COUNT(*))
    ORDER BY COUNT(*) FILTER (WHERE r.result IN ('correct', 'near'))::float / COUNT(*) ASC LIMIT 200`;
  const named = await itemTitles(rows.map((row) => ({ type: row.type, id: row.id })));
  return rows.map((row) => ({
    type: row.type,
    id: row.id,
    step: row.step,
    n: Number(row.n),
    ok: Number(row.ok),
    idk: Number(row.idk),
    title: named.get(`${row.type}:${row.id}`)?.title ?? null,
  }));
}

export async function textsOutOfPlace(language: string, testers = false): Promise<TextRow[]> {
  const rows = await db.$queryRaw<{ id: number; title: string; level: string; track: "listening" | "reading"; n: bigint; mean: number }[]>`
    SELECT t.id, t.title, t.level, s.track::text AS track, COUNT(*) AS n, AVG(s.first_score) AS mean
    FROM "text_state" s JOIN "text" t ON t.id = s.text_id
    WHERE t.language = ${language} AND s.first_score IS NOT NULL ${testers ? Prisma.empty : Prisma.sql`AND s.user_id IN (SELECT id FROM "user" WHERE NOT is_tester AND NOT is_admin)`}
    GROUP BY 1, 2, 3, 4
    HAVING COUNT(*) >= ${TEXT_MIN} AND (AVG(s.first_score) < ${TEXT_LOW}::float8 OR AVG(s.first_score) > ${TEXT_HIGH}::float8)
    ORDER BY 6 ASC`;
  return rows.map((row) => ({ ...row, n: Number(row.n), mean: Number(row.mean) }));
}

const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;
const LANGUAGE_NAMES: Record<string, string> = { fr: "French", de: "German" };

/**
 * What «سلامت محتوا» shows, as one text for Claude Code (owner, 3 Dec 2026: content lives in the content packs
 * and is fixed there, never in the panel). Null when nothing is flagged.
 */
export function healthReport(language: string, suspects: SuspectRow[], texts: TextRow[]): string | null {
  if (suspects.length === 0 && texts.length === 0) return null;
  const name = LANGUAGE_NAMES[language] ?? language;
  const lines = [
    `Learners of Polyra's ${name} struggle with what is listed below (from their answers). Check each in content/${language}/ and fix what is wrong in the pack: a wrong meaning, a misleading sentence, a wrong option, a text in the wrong place. If an item is right and only hard, say so and leave it.`,
  ];
  if (suspects.length > 0) {
    lines.push("", `Items mostly answered wrong or with «I don't know» at one step (at least ${SUSPECT_MIN} answers):`);
    for (const row of suspects) {
      lines.push(`- ${row.type} ${row.id}${row.title ? ` «${row.title}»` : " (no longer in the database)"}, step ${row.step}: ${percent(row.ok, row.n)} right, ${percent(row.idk, row.n)} «I don't know», ${row.n} answers`);
    }
  }
  if (texts.length > 0) {
    lines.push("", `Texts whose first attempt is far too hard (under ${percent(TEXT_LOW, 1)}) or too easy (over ${percent(TEXT_HIGH, 1)}) for their place (at least ${TEXT_MIN} learners):`);
    for (const row of texts) lines.push(`- text ${row.id} «${row.title}», ${row.level}, ${row.track}: mean ${percent(row.mean, 1)} over ${row.n} first attempts`);
  }
  return lines.join("\n");
}
