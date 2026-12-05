import { describe, expect, it } from "vitest";
import { errorCode, errorSeed } from "@/lib/error-code";
import { copyStateOf, errorReport, errorsReport, kindOfWhere, placeOfWhere, type ErrorGroup } from "@/server/error-report";

describe("error codes (PRD §15.9)", () => {
  it("gives the same short code to the same error, and letters nobody confuses when reading it out", () => {
    const code = errorCode("render /admin/order|Cannot read properties of undefined (reading 'level')");
    expect(code).toMatch(/^E[2-9A-HJKMNP-Z]{6}$/);
    expect(errorCode("render /admin/order|Cannot read properties of undefined (reading 'level')")).toBe(code);
    expect(errorCode("render /admin/order|Cannot read properties of undefined (reading 'lemma')")).not.toBe(code);
    // A server error is coded from its digest, which is all the browser's error screen has.
    expect(errorCode("3028892782")).toBe(errorCode("3028892782"));
  });

  it("treats errors that differ only in numbers as the same error", () => {
    expect(errorSeed("action /admin/create", "Word 12 not found in batch 4")).toBe(errorSeed("action /admin/create", "Word 873 not found in batch 9"));
    expect(errorSeed("action /admin/create", "Word 12 not found")).not.toBe(errorSeed("action /admin/order", "Word 12 not found"));
  });

  it("spreads codes out: a thousand different errors get a thousand codes", () => {
    const codes = new Set(Array.from({ length: 1000 }, (_, index) => errorCode(`route /api/x|failure kind ${String.fromCharCode(65 + (index % 26))}${index}`)));
    expect(codes.size).toBe(1000);
  });
});

describe("the text «کپی برای Claude Code» copies", () => {
  const group: ErrorGroup = {
    code: "E4KQ7MZ",
    kind: "server",
    count: 3,
    users: 1,
    first: new Date("2026-10-12T08:14:00Z"),
    last: new Date("2026-10-14T09:02:00Z"),
    where: "action /admin/create",
    message: "Unique constraint failed",
    stack: "Error: Unique constraint failed\n    at createBatch (src/server/content/batches.ts:88:17)",
    requestId: "3017744921",
    phone: "+989120000001",
    fresh: 3,
    copiedAt: null,
  };

  it("says what to do and holds everything known about the error", () => {
    expect(errorReport(group)).toBe(
      [
        "This problem happened in Polyra. Find the cause and fix it.",
        "",
        "Code: E4KQ7MZ",
        "Kind: server (on the server)",
        "Seen: 3 times, first 2026-10-12T08:14:00.000Z, last 2026-10-14T09:02:00.000Z, signed-in users: 1",
        "Where: action /admin/create",
        "Message: Unique constraint failed",
        "Digest: 3017744921",
        "Stack:",
        "Error: Unique constraint failed",
        "    at createBatch (src/server/content/batches.ts:88:17)",
      ].join("\n"),
    );
    // The learner's phone number never goes into the text.
    expect(errorReport(group)).not.toContain("912");
  });

  it("names a browser error by its page", () => {
    const text = errorReport({ ...group, kind: "browser", where: "browser /admin/audio", count: 1, users: 0, requestId: null, stack: null });
    expect(text).toContain("Seen: once, 2026-10-14T09:02:00.000Z\n");
    expect(text).toContain("Kind: browser (in the browser)\n");
    expect(text).toContain("Where: /admin/audio\n");
    expect(text).not.toContain("Digest");
    expect(kindOfWhere("browser /admin/audio")).toBe("browser");
    expect(kindOfWhere("render /admin")).toBe("server");
  });

  it("knows each kind by the start of its place", () => {
    expect(kindOfWhere("sound /learn/fr/session")).toBe("sound");
    expect(kindOfWhere("slow database")).toBe("slow");
    expect(kindOfWhere("job machine-voice")).toBe("job");
    expect(kindOfWhere("session.answer")).toBe("server");
    expect(placeOfWhere("sound /learn/fr/session")).toBe("/learn/fr/session");
    expect(placeOfWhere("session.answer")).toBe("session.answer");
  });

  it("says an error copied before and seen again is not fixed", () => {
    const again = { ...group, fresh: 2, copiedAt: new Date("2026-10-13T10:00:00Z") };
    expect(copyStateOf(group)).toBe("new");
    expect(copyStateOf(again)).toBe("again");
    expect(copyStateOf({ ...group, fresh: 0, copiedAt: new Date() })).toBe("sent");
    expect(errorReport(again)).toContain("Not fixed: it was copied for you on 2026-10-13T10:00:00.000Z and happened 2 times since.");
    expect(errorReport(group)).not.toContain("Not fixed");
  });
});

describe("«کپی همه تازه‌ها»", () => {
  const base: ErrorGroup = {
    code: "E4KQ7MZ",
    kind: "server",
    count: 1,
    users: 0,
    first: new Date("2026-12-01T08:00:00Z"),
    last: new Date("2026-12-01T08:00:00Z"),
    where: "route /api/learn/session",
    message: "boom",
    stack: Array.from({ length: 60 }, (_, index) => `    at frame${index}`).join("\n"),
    requestId: null,
    phone: null,
    fresh: 1,
    copiedAt: null,
  };

  it("puts every error under its own heading, says which came back, and keeps long stacks short", () => {
    const text = errorsReport([base, { ...base, code: "E7K2QXM", kind: "slow", where: "slow /learn/fr", message: "The page took 9.1 s to open", stack: "server answered after 6.0 s", copiedAt: new Date("2026-11-30T00:00:00Z") }], 3);
    expect(text.split("\n")[0]).toBe("These 2 problems happened in Polyra since the errors were last copied. Find the cause of each and fix it.");
    expect(text).toContain("One of them was copied before and happened again, so the earlier fix did not hold.");
    expect(text).toContain("3 more are waiting; they come with the next copy.");
    expect(text).toContain("=== 1/2 · E4KQ7MZ ===");
    expect(text).toContain("=== 2/2 · E7K2QXM ===\nCode: E7K2QXM\nKind: slow (too slow)");
    expect(text).toContain("Details:\nserver answered after 6.0 s");
    expect(text).toContain("    at frame39\n    … 20 more lines");
    expect(text).not.toContain("frame40");
  });
});
