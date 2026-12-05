import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Learners' reports are closed from the code (owner, 3 Dec 2026: the panel decides nothing). Claude Code fixes the
 * content packs from the copied reports (`copy.ts`) and lists each report it settled in `content/reports.json`, in the
 * same change as the fix:
 *
 *   { "reports": [{ "id": 12, "reported": "2026-12-03T10:15:02.123Z", "outcome": "right", "note": "accepted «grande»" }] }
 *
 * `reported` is the report's time as the copied text gives it, so an id of an older database never closes another
 * learner's report. `outcome`: `right` (the learner was right: «حق با تو بود» reaches them, `rightAfterAll`), `fixed`
 * (the content was fixed, the learner was not right) or `rejected` (nothing to fix). `note` is for the reader. At every
 * server start, after the content load, each open report listed is closed that way; one already closed stays as it is.
 */

export const REPORT_OUTCOMES = ["right", "fixed", "rejected"] as const;
export type ReportOutcome = (typeof REPORT_OUTCOMES)[number];
export type SettledReport = { id: number; reported: string; outcome: ReportOutcome };

const FILE = join("content", "reports.json");

/** Reads and checks `content/reports.json` without a database (also run by `npm run content:check`); none when there is no file. */
export function readReportFile(root = process.cwd()): { reports: SettledReport[]; errors: string[] } {
  const path = join(root, FILE);
  if (!existsSync(path)) return { reports: [], errors: [] };
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    return { reports: [], errors: [`${FILE}: not valid JSON (${error instanceof Error ? error.message : String(error)})`] };
  }
  const list = data && typeof data === "object" && !Array.isArray(data) ? (data as { reports?: unknown }).reports : undefined;
  if (!Array.isArray(list)) return { reports: [], errors: [`${FILE}: needs { "reports": [ … ] }`] };
  const reports: SettledReport[] = [];
  const errors: string[] = [];
  const seen = new Set<number>();
  list.forEach((entry, index) => {
    const at = `${FILE}: report ${index + 1}`;
    const item = (entry ?? {}) as Record<string, unknown>;
    const { id, reported, outcome } = item;
    if (!Number.isInteger(id) || (id as number) < 1) return errors.push(`${at}: "id" must be the report's number`);
    if (typeof reported !== "string" || Number.isNaN(Date.parse(reported)))
      return errors.push(`${at} (${id}): "reported" must be the report's time, as the copied text gives it`);
    if (!REPORT_OUTCOMES.includes(outcome as ReportOutcome)) return errors.push(`${at} (${id}): "outcome" must be one of ${REPORT_OUTCOMES.join(", ")}`);
    if (seen.has(id as number)) return errors.push(`${at} (${id}): listed twice`);
    seen.add(id as number);
    reports.push({ id: id as number, reported, outcome: outcome as ReportOutcome });
  });
  return { reports, errors };
}
