import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";

/** The script the server runs at every start to load the content packs (docker-entrypoint.sh). */
export const PACK_ENTRY = "scripts/content/load.ts";

/** `import … from "x"`, `export … from "x"`, `import "x"` and `import("x")`. */
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["']([^"']+)["']/g;
const TRY = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

function resolveLocal(root: string, from: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) base = join(root, "src", specifier.slice(2));
  else if (specifier.startsWith(".")) base = join(dirname(from), specifier);
  else return null;
  for (const ending of TRY) {
    const path = base + ending;
    if (existsSync(path) && statSync(path).isFile()) return path;
  }
  return null;
}

/**
 * Every file of ours the start-up content load runs, found by following the imports from `PACK_ENTRY` (paths from
 * `root`, sorted). Left out: the generated database client (`prisma/schema.prisma` stands for it) and the interface
 * text, which only words the loader's reports (as before, DECISIONS.md 3 Dec 2026). A deploy that
 * changes other code (pages, the learner's sessions, sales, the panel) leaves this list as it was, so the start does
 * not build and check every pack again (DECISIONS.md 5 Dec 2026).
 */
export function packCodeFiles(root = process.cwd(), entry = PACK_ENTRY): string[] {
  const seen = new Set<string>();
  const waiting = [join(root, entry)];
  const skipped = [join(root, "src", "generated"), join(root, "src", "i18n")];
  while (waiting.length > 0) {
    const file = waiting.pop()!;
    if (seen.has(file) || skipped.some((dir) => file.startsWith(dir)) || !existsSync(file)) continue;
    seen.add(file);
    if (!/\.tsx?$/.test(file)) continue;
    for (const match of readFileSync(file, "utf8").matchAll(SPECIFIER)) {
      const found = resolveLocal(root, file, match[1]);
      if (found && !seen.has(found)) waiting.push(found);
    }
  }
  return [...seen].map((file) => relative(root, file)).sort();
}
