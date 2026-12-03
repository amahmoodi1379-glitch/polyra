import "dotenv/config";
import { db } from "@/server/db";
import type { LanguageCode } from "@/server/content/languages";
import { loadPacks } from "@/server/content/packs/load";

/**
 * Loads the content packs (content/<language>/) into the database: what is new since the last load,
 * through the panel's importers, approved and published when ready (src/server/content/packs/load.ts).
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
  // A language that stopped is on «خطاها»; the other was loaded all the same.
  if (reports.some((report) => report.failed)) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error("[content] the content packs were not loaded:", error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
