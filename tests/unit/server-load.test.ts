import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { packCodeFiles } from "@/server/content/packs/code-files";
import { reloadDue } from "@/server/learn/content";
import { processName } from "@/server/server-facts";

/** What keeps the live server's processor for people (DECISIONS.md 5 Dec 2026, second look). */

describe("the content kept in memory is read again only when it changed", () => {
  const kept = { stamp: "85", age: 10 * 60_000, localDue: false };

  it("waits while the start-up content load still writes, and reads once it is done", () => {
    expect(reloadDue(kept, { version: "85", loading: false })).toBe(false);
    expect(reloadDue(kept, { version: "86", loading: true })).toBe(false);
    expect(reloadDue(kept, { version: "86", loading: false })).toBe(true);
    // A load that writes for over an hour no longer holds it.
    expect(reloadDue({ ...kept, age: 61 * 60_000 }, { version: "86", loading: true })).toBe(true);
  });

  it("reads at most every three minutes unless this server just logged a change", () => {
    expect(reloadDue({ ...kept, age: 60_000 }, { version: "86", loading: false })).toBe(false);
    expect(reloadDue({ ...kept, age: 60_000, localDue: true }, { version: "86", loading: false })).toBe(true);
    // A change logged on this server that did not move the version reads nothing.
    expect(reloadDue({ ...kept, localDue: true }, { version: "85", loading: false })).toBe(false);
  });

  it("without a version, reads every five minutes", () => {
    expect(reloadDue({ ...kept, age: 4 * 60_000 }, null)).toBe(false);
    expect(reloadDue({ ...kept, age: 5 * 60_000 }, null)).toBe(true);
  });
});

describe("the start-up content load is built again only when its own code changed", () => {
  it("follows the imports from the load script, and leaves out other code, the generated client and interface text", () => {
    const root = mkdtempSync(join(tmpdir(), "polyra-closure-"));
    const write = (path: string, text: string) => {
      mkdirSync(join(root, path, ".."), { recursive: true });
      writeFileSync(join(root, path), text);
    };
    write("scripts/content/load.ts", 'import { loadPacks } from "@/server/content/packs/load";\nimport "dotenv/config";\n');
    write("src/server/content/packs/load.ts", 'import { db } from "@/server/db";\nexport { parse } from "./parse";\nimport type { X } from "@/generated/prisma/client";\nimport fa from "@/i18n/fa.json";\n');
    write("src/server/content/packs/parse.ts", "export const parse = () => import(\"../rules\");\n");
    write("src/server/content/rules/index.ts", "export const rules = 1;\n");
    write("src/server/db.ts", "export const db = 1;\n");
    write("src/generated/prisma/client.ts", "export type X = 1;\n");
    write("src/i18n/fa.json", "{}");
    write("src/server/learn/session.ts", 'import { db } from "@/server/db";\n');
    expect(packCodeFiles(root)).toEqual([
      "scripts/content/load.ts",
      "src/server/content/packs/load.ts",
      "src/server/content/packs/parse.ts",
      "src/server/content/rules/index.ts",
      "src/server/db.ts",
    ]);
  });

  it("finds the real loader's code without the app's pages and sessions", () => {
    const files = packCodeFiles();
    expect(files).toContain("src/server/content/packs/load.ts");
    expect(files).toContain("src/server/content/packs/build.ts");
    expect(files.some((file) => file.startsWith("src/app/") || file.startsWith("src/components/") || file.startsWith("src/i18n/"))).toBe(false);
    expect(files).not.toContain("src/server/learn/session.ts");
    expect(files).not.toContain("src/server/billing/orders.ts");
  });
});

describe("the processes of the service, by name", () => {
  it("tells the app, the machine voice, Piper and the content load apart", () => {
    expect(processName("node node_modules/next/dist/bin/next start --port 3000")).toBe("app");
    expect(processName("next-server (v16.3.8)")).toBe("app");
    expect(processName("node --import tsx scripts/audio/worker.ts")).toBe("machine voice");
    expect(processName("/opt/piper/piper --model fr.onnx --output_raw")).toBe("Piper");
    expect(processName("node node_modules/tsx/dist/cli.mjs scripts/content/load.ts --skip-unchanged")).toBe("content load");
    expect(processName("sh -c sleep 60")).toBe("other");
  });
});
