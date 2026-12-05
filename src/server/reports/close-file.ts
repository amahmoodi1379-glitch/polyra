import { db } from "@/server/db";
import { markFixed, rejectReport } from "./admin";
import { readReportFile, type ReportOutcome } from "./report-file";

export { readReportFile };

/** How far the time in the file may be from the report's own (a copy keeps milliseconds; a writer may drop them). */
const SAME_TIME_MS = 1000;

export type ReportFileResult = {
  /** Reports closed at this start, and whether the learner heard «حق با تو بود». */
  closed: { id: number; outcome: ReportOutcome; right: boolean }[];
  /** Listed reports this database does not have (another database's, or the time does not match). */
  unknown: number[];
  errors: string[];
};

/** Closes the open reports `content/reports.json` lists (the server start, after the content load). */
export async function closeReportsFromFile(root?: string, now = new Date()): Promise<ReportFileResult> {
  const { reports, errors } = readReportFile(root);
  const result: ReportFileResult = { closed: [], unknown: [], errors };
  if (reports.length === 0) return result;
  const rows = new Map(
    (await db.contentReport.findMany({ where: { id: { in: reports.map((item) => item.id) } }, select: { id: true, status: true, created_at: true } })).map(
      (row) => [row.id, row],
    ),
  );
  for (const item of reports) {
    const row = rows.get(item.id);
    if (!row || Math.abs(row.created_at.getTime() - Date.parse(item.reported)) > SAME_TIME_MS) {
      result.unknown.push(item.id);
      continue;
    }
    if (row.status !== "open") continue;
    const reply = item.outcome === "rejected" ? await rejectReport(null, item.id) : await markFixed(null, item.id, item.outcome === "right", now);
    if (reply.ok) result.closed.push({ id: item.id, outcome: item.outcome, right: reply.right });
  }
  return result;
}
