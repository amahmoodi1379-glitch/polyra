import "dotenv/config";
import { db } from "@/server/db";
import { logError } from "@/server/errors";
import type { LanguageCode } from "@/server/content/languages";
import { loadPacks } from "@/server/content/packs/load";

/**
 * Loads the content packs (content/<language>/) into the database: what is new since the last load,
 * through the panel's importers, approved and published when ready, then opens the levels that
 * content/<language>/release.json lists (src/server/content/packs/load.ts, release.ts).
 * The server runs it at every start (docker-entrypoint.sh; CONTENT_PACKS=off turns that off).
 *
 *   npm run content:load            (both languages)
 *   npm run content:load -- de
 *   --skip-unchanged                (the server start: a language whose files and app build are the ones of its
 *                                   last complete load is not built again)
 */
async function main() {
  const args = process.argv.slice(2);
  const languages = args.filter((arg): arg is LanguageCode => arg === "fr" || arg === "de");
  const started = Date.now();
  const reports = await loadPacks({
    languages: languages.length ? languages : undefined,
    skipUnchanged: args.includes("--skip-unchanged"),
    log: (line) => console.log(`[content] ${line}`),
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
    const release = [...(report.releaseErrors ?? []), ...(report.release?.problems ?? [])];
    if (release.length > 0) {
      const error = new Error(`Levels of ${report.language} not as content/${report.language}/release.json says: ${release[0].split("\n")[0]}`);
      error.stack = release.join("\n\n");
      await logError("job content-release", error);
    }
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
