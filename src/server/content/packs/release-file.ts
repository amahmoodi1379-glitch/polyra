import { readFileSync } from "node:fs";
import { join } from "node:path";

/** `content/<language>/release.json`, read without a database (the loader applies it in `release.ts`; `npm run content:check` checks it). */

export type Release = { open: string[]; live: boolean };
export const RELEASE_FILE = "release.json";

/** The release file of one language, checked against its levels; null release when the file is missing. */
export function readRelease(language: string, levels: string[], root = process.cwd()): { release: Release | null; errors: string[] } {
  let text: string;
  try {
    text = readFileSync(join(root, "content", language, RELEASE_FILE), "utf8");
  } catch {
    return { release: null, errors: [] };
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return { release: null, errors: [`content/${language}/${RELEASE_FILE} is not JSON: ${(error as Error).message}`] };
  }
  const where = `content/${language}/${RELEASE_FILE}`;
  const record = (value ?? {}) as { open?: unknown; live?: unknown };
  const errors: string[] = [];
  if (!Array.isArray(record.open) || record.open.some((level) => typeof level !== "string")) errors.push(`${where}: "open" must be a list of levels`);
  if (typeof record.live !== "boolean") errors.push(`${where}: "live" must be true or false`);
  if (errors.length > 0) return { release: null, errors };
  const open = record.open as string[];
  const unknown = open.filter((level) => !levels.includes(level));
  if (unknown.length > 0) errors.push(`${where}: ${unknown.join(", ")} not among the levels (${levels.join(", ")})`);
  // Learners climb from the first level: open levels are always a run from the bottom.
  const run = levels.slice(0, open.length);
  if (unknown.length === 0 && open.some((level, index) => level !== run[index])) errors.push(`${where}: open levels must run from ${levels[0]} without a gap (${run.join(", ")})`);
  if (record.live && open.length === 0) errors.push(`${where}: a live language needs its first level open`);
  return errors.length > 0 ? { release: null, errors } : { release: { open, live: record.live as boolean }, errors };
}
