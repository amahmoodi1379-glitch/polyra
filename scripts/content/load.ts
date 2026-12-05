import "dotenv/config";
import { waitForQuiet } from "@/server/app-busy";
import { db } from "@/server/db";
import { logError } from "@/server/errors";
import type { LanguageCode } from "@/server/content/languages";
import { loadPacks } from "@/server/content/packs/load";
import { closeReportsFromFile } from "@/server/reports/close-file";

/**
 * Loads the content packs (content/<language>/) into the database: what is new since the last load,
 * through the panel's importers, approved and published when ready, then opens the levels that
 * content/<language>/release.json lists (src/server/content/packs/load.ts, release.ts). Last, it closes the learners'
 * reports content/reports.json lists (src/server/reports/close-file.ts).
 * The server runs it at every start (docker-entrypoint.sh; CONTENT_PACKS=off turns that off).
 *
 *   npm run content:load            (both languages)
 *   npm run content:load -- de
 *   --skip-unchanged                (the server start: a language whose files and app build are the ones of its
 *                                   last complete load is not built again)
 */
/**
 * The load's connections carry this name in the database: while one is open, the app keeps the content it has instead
 * of reading every language again after each step (`LOADER_APP_NAME` in src/server/learn/content.ts).
 */
process.env.PGAPPNAME ??= "polyra-content-load";
/** Before each part, the load waits up to this long while people use the app. */
const QUIET_WAIT_MS = 30_000;

async function main() {
  const args = process.argv.slice(2);
  const languages = args.filter((arg): arg is LanguageCode => arg === "fr" || arg === "de");
  const started = Date.now();
  const reports = await loadPacks({
    languages: languages.length ? languages : undefined,
    skipUnchanged: args.includes("--skip-unchanged"),
    log: (line) => console.log(`[content] ${line}`),
    pause: () => waitForQuiet(QUIET_WAIT_MS),
  });
  console.log(`[content] done in ${Math.round((Date.now() - started) / 1000)} s`);
  // What the importers refused stays out of the app: «خطاها» shows it under «پس‌زمینه» (PRD §15.9), and the owner
  // copies it for Claude Code, who fixes the pack (the panel changes no content since 3 Dec 2026).
  for (const report of reports) {
    const refused = report.levels.flatMap((level) => level.rejected.map((line) => `${level.level} refused: ${line}`));
    const skipped = report.levels.flatMap((level) => level.skipped.map((line) => `${level.level} skipped: ${line}`));
    if (refused.length + skipped.length + report.packErrors > 0) {
      const error = new Error(
        `Content packs for ${report.language}: ${refused.length} items refused, ${skipped.length} skipped, ${report.packErrors} pack errors (npm run content:check -- ${report.language})`,
      );
      error.stack = [...refused, ...skipped].slice(0, 200).join("\n") || error.message;
      await logError("job content-load", error);
    }
    if (report.blocked > 0) {
      const error = new Error(`Content packs for ${report.language}: ${report.blocked} loaded items are not published, since they miss a publish condition`);
      error.stack = report.held.join("\n") || error.message;
      await logError("job content-publish", error);
    }
    if (report.missing) await logError("job content-load", new Error(`Content packs for ${report.language}: ${report.missing}`));
    const release = [...(report.releaseErrors ?? []), ...(report.release?.problems ?? [])];
    if (release.length > 0) {
      const error = new Error(`Levels of ${report.language} not as content/${report.language}/release.json says: ${release[0].split("\n")[0]}`);
      error.stack = release.join("\n\n");
      await logError("job content-release", error);
    }
  }
  // Reports Claude Code settled: closed after the load, so a fix has reached the app when its learner hears of it.
  const settled = await closeReportsFromFile();
  if (settled.closed.length > 0) {
    const right = settled.closed.filter((item) => item.right).length;
    console.log(`[content] closed ${settled.closed.length} reports from content/reports.json (${right} learners told they were right)`);
  }
  if (settled.unknown.length > 0)
    console.log(
      `[content] content/reports.json lists ${settled.unknown.length} reports this database does not have: ${settled.unknown.slice(0, 20).join(", ")}`,
    );
  if (settled.errors.length > 0) {
    const error = new Error(`content/reports.json: ${settled.errors[0]}`);
    error.stack = settled.errors.join("\n");
    await logError("job content-reports", error);
  }
  // A language that stopped is on «خطاها» too; the other was loaded all the same.
  if (reports.some((report) => report.failed)) process.exitCode = 1;
}

main()
  .catch(async (error) => {
    console.error("[content] the content packs were not loaded:", error);
    await logError("job content-load", error).catch(() => undefined);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
