import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { packCodeFiles } from "@/server/content/packs/code-files";
import { reloadDue } from "@/server/learn/content";
import { HOLD_LIMITS, nextHold, type Hold } from "@/server/app-busy";
import { mountOf } from "@/server/content/audio/disk-check";
import { parseProcessorList, processorPlan } from "@/server/processor-plan";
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

describe("the app gets the processor before the work beside it (DECISIONS.md 6 Dec 2026)", () => {
  const all = parseProcessorList("0-47");

  it("reads the processor lists Linux writes", () => {
    expect(parseProcessorList("0-3")).toEqual([0, 1, 2, 3]);
    expect(parseProcessorList("0-1,4,6-7\n")).toEqual([0, 1, 4, 6, 7]);
    expect(parseProcessorList("")).toEqual([]);
    expect(all).toHaveLength(48);
  });

  it("puts the app, the content load and the voice on one processor when the share is below two", () => {
    expect(processorPlan(0.35, all)).toEqual({ app: [47], voice: 47 });
    expect(processorPlan(1, all)).toEqual({ app: [47], voice: 47 });
    expect(processorPlan(1.5, all)).toEqual({ app: [47], voice: 47 });
  });

  it("gives the app as many processors as its share from two on, the voice on one of them", () => {
    expect(processorPlan(2, all)).toEqual({ app: [46, 47], voice: 47 });
    expect(processorPlan(2.5, all)).toEqual({ app: [45, 46, 47], voice: 47 });
    expect(processorPlan(4, [0, 1, 2, 3])).toEqual({ app: null, voice: 3 });
  });

  it("leaves the app free without a limit, and pins nothing when the list is unknown", () => {
    expect(processorPlan(null, all)).toEqual({ app: null, voice: 47 });
    expect(processorPlan(0.5, [])).toBeNull();
  });

  it("knows whether the storage folder is on a disk of its own", () => {
    const mountinfo = [
      "540 480 0:52 / / rw,relatime master:1 - overlay overlay rw",
      "541 540 0:55 / /proc rw,nosuid - proc proc rw",
      "560 540 8:1 /volumes/abc /app/storage rw,relatime - ext4 /dev/sda1 rw",
      "561 540 8:1 /etc/hosts /etc/hosts rw - ext4 /dev/sda1 rw",
      "562 540 8:2 / /data\\040disk rw - ext4 /dev/sdb rw",
    ].join("\n");
    expect(mountOf("/app/storage", mountinfo)).toBe("/app/storage");
    expect(mountOf("/app/storage/audio", mountinfo)).toBe("/app/storage");
    expect(mountOf("/app/storagex", mountinfo)).toBeNull();
    expect(mountOf("/app/other", mountinfo)).toBeNull();
    expect(mountOf("/data disk/files", mountinfo)).toBe("/data disk");
  });
});

describe("Piper is held while people use the app, and still goes on (DECISIONS.md 6 Dec 2026)", () => {
  const free: Hold = { held: false, since: 0, forced: false };

  it("holds it as soon as the app works and lets it go once the app is quiet", () => {
    expect(nextHold(free, 1_000, 10_000)).toBe(free);
    const held = nextHold(free, 1_000, 200);
    expect(held).toEqual({ held: true, since: 1_000, forced: false });
    expect(nextHold(held, 4_000, 1_500)).toBe(held);
    expect(nextHold(held, 5_000, HOLD_LIMITS.busyMs)).toEqual({ held: false, since: 5_000, forced: false });
  });

  it("lets it run a few seconds after a long hold, then holds it again while the app is still busy", () => {
    let state = nextHold(free, 0, 100);
    for (let now = 250; now < HOLD_LIMITS.holdMaxMs; now += 250) state = nextHold(state, now, 100);
    expect(state.held).toBe(true);
    state = nextHold(state, HOLD_LIMITS.holdMaxMs, 100);
    expect(state).toEqual({ held: false, since: HOLD_LIMITS.holdMaxMs, forced: true });
    expect(nextHold(state, HOLD_LIMITS.holdMaxMs + HOLD_LIMITS.runMs - 1, 100).held).toBe(false);
    expect(nextHold(state, HOLD_LIMITS.holdMaxMs + HOLD_LIMITS.runMs, 100).held).toBe(true);
    // A quiet app ends the forced run at once; the next busy moment holds it straight away.
    const quiet = nextHold(state, HOLD_LIMITS.holdMaxMs + 1_000, 5_000);
    expect(quiet.forced).toBe(false);
    expect(nextHold(quiet, HOLD_LIMITS.holdMaxMs + 1_250, 100).held).toBe(true);
  });
});
