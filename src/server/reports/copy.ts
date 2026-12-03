import { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { describe, loadReports, logsOf, type ReportRow, type ReportWithUser } from "./list";

/**
 * «کپی همه تازه‌ها» on «گزارش‌های اشکال» (owner, 3 Dec 2026): the panel changes no content, so learners' reports go to
 * Claude Code as one text and are fixed in the content packs. A report is copied once (`content_report.copied_at`);
 * a new report on an item whose report was copied before says so, since the earlier fix did not hold.
 */

/** At most this many reports in one copy; the rest come with the next. */
export const REPORTS_COPY_MAX = 40;

export type PendingReport = ReportRow & { /** The last time a report on the same item was copied, if ever. */ copiedBefore: Date | null };

const inLanguage = (language: string | null) => (language ? Prisma.sql`AND l.language = ${language}` : Prisma.empty);

/** Open reports not copied yet, in one language (the answer's) or all. */
export async function pendingReportCount(language: string | null): Promise<number> {
  const rows = await db.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM "content_report" r LEFT JOIN "review_log" l ON l.id = r.review_log_id
    WHERE r.status = 'open' AND r.copied_at IS NULL ${inLanguage(language)}`;
  return Number(rows[0]?.n ?? 0);
}

/** The reports «کپی همه تازه‌ها» takes, newest first, and how many more wait. */
export async function pendingReports(language: string | null, limit = REPORTS_COPY_MAX): Promise<{ items: PendingReport[]; more: number }> {
  const ids = (
    await db.$queryRaw<{ id: number }[]>`SELECT r.id FROM "content_report" r LEFT JOIN "review_log" l ON l.id = r.review_log_id
      WHERE r.status = 'open' AND r.copied_at IS NULL ${inLanguage(language)} ORDER BY r.created_at DESC, r.id DESC`
  ).map((row) => row.id);
  const taken = ids.slice(0, limit);
  const found = new Map((await loadReports({ id: { in: taken } }, undefined, taken.length)).map((row) => [row.id, row]));
  const reports = taken.map((id) => found.get(id)).filter((row): row is ReportWithUser => !!row);
  return { items: await withCopiedBefore(await describe(reports, await logsOf(reports))), more: ids.length - taken.length };
}

/** Adds to each report when a report on its item was last copied. */
export async function withCopiedBefore(rows: ReportRow[]): Promise<PendingReport[]> {
  if (rows.length === 0) return [];
  const copied = await db.contentReport.groupBy({
    by: ["item_type", "item_id"],
    where: { copied_at: { not: null }, OR: rows.map((row) => ({ item_type: row.item.type, item_id: row.item.id })) },
    _max: { copied_at: true },
  });
  const last = new Map(copied.map((row) => [`${row.item_type}:${row.item_id}`, row._max.copied_at]));
  return rows.map((row) => ({ ...row, copiedBefore: last.get(`${row.item.type}:${row.item.id}`) ?? null }));
}

/** Marks reports as copied; one copied before keeps its first time. Returns how many changed. */
export async function markReportsCopied(ids: number[], now = new Date()): Promise<number> {
  if (ids.length === 0) return 0;
  return (await db.contentReport.updateMany({ where: { id: { in: ids }, copied_at: null }, data: { copied_at: now } })).count;
}

const LANGUAGES: Record<string, string> = { fr: "French", de: "German" };
const REASONS: Record<ReportRow["reason"], string> = {
  my_answer_ok: "the learner says their own answer is right too",
  answer_wrong: "the learner says the answer the app expects is wrong",
  audio: "the learner says the sound is wrong",
  translation: "the learner says the translation or meaning is wrong",
  other: "something else (see the learner's note)",
};
const RESULTS: Record<string, string> = {
  correct: "counted right",
  near: "counted almost right",
  wrong: "counted wrong",
  idk: "the learner pressed «I don't know»",
  seen: "not scored",
};

function block(row: PendingReport): string[] {
  const lines = [
    `Report: ${row.id}`,
    `Language: ${row.language ? (LANGUAGES[row.language] ?? row.language) : "unknown"}`,
    `Problem: ${REASONS[row.reason]}`,
    `Item: ${row.item.type} ${row.item.id}${row.item.title ? ` «${row.item.title}»` : " (no longer in the database)"}`,
  ];
  if (row.code) lines.push(`Exercise: ${row.code}`);
  if (row.sentence) lines.push(`Sentence: «${row.sentence.text}»${row.sentence.translation ? ` (Persian: «${row.sentence.translation}»)` : ""}`);
  lines.push(`Learner answered: ${row.raw?.trim() ? `«${row.raw.trim()}»` : "(nothing typed)"}${row.result ? `, ${RESULTS[row.result] ?? row.result}` : ""}`);
  if (row.note?.trim()) lines.push(`Learner's note: «${row.note.trim()}»`);
  lines.push(`Reported: ${row.createdAt.toISOString()}`);
  if (row.sameItem > 1) lines.push(`Open reports on this item: ${row.sameItem}`);
  if (row.copiedBefore) {
    lines.push(`Reported again: a report on this item was copied for you on ${row.copiedBefore.toISOString()}; the fix did not hold, or has not reached the app yet.`);
  }
  return lines;
}

/** The text «کپی» puts on the clipboard: what Claude Code needs to check each report and fix the content packs. */
export function reportsText(rows: PendingReport[], more = 0): string {
  const n = rows.length;
  const head = [
    n === 1
      ? "A learner reported this problem with Polyra's content."
      : `Learners reported these ${n} problems with Polyra's content since the reports were last copied.`,
    "The content lives in the content packs (content/<language>/). For each report, check whether the learner is right. If so, fix the pack, and anything else with the same mistake; if not, say why and leave it.",
    'Then list each report you settled in content/reports.json, in the same change: { "id": <Report>, "reported": "<Reported>", "outcome": "right" | "fixed" | "rejected" } ("right": the learner was right and is told so; "fixed": fixed, but the learner was not right; "rejected": nothing to fix). At the next start of the app the fix reaches it and the report is closed.',
  ];
  if (rows.some((row) => row.copiedBefore)) head.push("Some were reported again after an earlier copy, so the earlier fix did not hold.");
  if (more > 0) head.push(`${more} more are waiting; they come with the next copy.`);
  if (n === 1) return [...head, "", ...block(rows[0])].join("\n");
  return [...head, ...rows.flatMap((row, index) => ["", `=== ${index + 1}/${n} · report ${row.id} ===`, ...block(row)])].join("\n");
}
