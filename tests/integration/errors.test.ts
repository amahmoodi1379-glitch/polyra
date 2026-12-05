import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { errorCode, errorSeed } from "@/lib/error-code";
import { logError } from "@/server/errors";
import { errorCounts, listErrors, markErrorsCopied, pendingErrorCount, pendingErrors } from "@/server/errors-list";
import { resetDb, testDb } from "./db";

// The route reads who is asking from the request; here nobody is signed in and the address is fixed.
vi.mock("@/server/auth/session", () => ({ clientIp: async () => "10.9.9.9", getCurrentUser: async () => null }));

beforeEach(resetDb);
afterAll(() => testDb.$disconnect());

const rows = () => testDb.errorLog.findMany({ orderBy: { ts: "asc" } });

describe("error_log (PRD §15.9)", () => {
  it("stores every repeat of an error under the same code", async () => {
    const first = await logError("action /admin/create", new Error("Word 12 not found"), { userId: 4 });
    const again = await logError("action /admin/create", new Error("Word 873 not found"));
    const other = await logError("action /admin/create", new Error("Batch is closed"));
    expect(first).toBe(errorCode(errorSeed("action /admin/create", "Word 12 not found")));
    expect(again).toBe(first);
    expect(other).not.toBe(first);
    const stored = await rows();
    expect(stored.map((row) => row.id.split("-")[0])).toEqual([first, first, other]);
    expect(stored[0]).toMatchObject({ id: first, where: "action /admin/create", message: "Word 12 not found", user_id: 4 });
    expect(stored[1].id).toMatch(new RegExp(`^${first}-[2-9A-Z]{4}$`));
    expect(stored[0].stack).toContain("Word 12 not found");
  });

  it("codes a server render error from its digest, the only thing the error screen knows", async () => {
    const code = await logError("render /admin/order", new Error("boom"), { requestId: "3028892782", seed: "3028892782" });
    expect(code).toBe(errorCode("3028892782"));
    expect((await rows())[0]).toMatchObject({ id: code, request_id: "3028892782" });
  });

  it("lists each error once with its count, newest first, and finds it by code, text or kind", async () => {
    await testDb.user.create({ data: { id: 4, phone: "+989120000004", session_length_min: 15 } });
    const repeated = await logError("action /admin/create", new Error("Word 1 not found"), { userId: 4 });
    await logError("action /admin/create", new Error("Word 2 not found"));
    const browser = await logError("browser /admin/audio", new Error("Cannot read properties of null (reading 'play')"), { userId: 4 });
    await logError("action /admin/create", new Error("Word 3 not found"), { userId: 4 });

    const all = await listErrors({});
    expect(all.items.map((item) => [item.code, item.kind, item.count, item.users])).toEqual([
      [repeated, "server", 3, 1],
      [browser, "browser", 1, 1],
    ]);
    expect(all.items[0]).toMatchObject({ message: "Word 3 not found", where: "action /admin/create", phone: "+989120000004" });
    expect(await errorCounts()).toEqual({ all: 2, server: 1, browser: 1, sound: 0, slow: 0, job: 0 });

    expect((await listErrors({ kind: "browser" })).items.map((item) => item.code)).toEqual([browser]);
    expect((await listErrors({ q: browser.toLowerCase() })).items.map((item) => item.code)).toEqual([browser]);
    expect((await listErrors({ q: "not found" })).items.map((item) => item.code)).toEqual([repeated]);
    expect((await listErrors({ q: "100%" })).items).toEqual([]);
  });

  it("tells the kinds apart: sound, slowness and background jobs have their own tab", async () => {
    const sound = await logError("sound /learn/fr/session", new Error("A sound file did not play (network)"));
    const slow = await logError("slow database", new Error("A database query took 2.4 s: SELECT 1"));
    const job = await logError("job machine-voice", new Error("Machine voice failed for word:12: piper exited"));
    const server = await logError("session.answer", new Error("boom"));
    expect(await errorCounts()).toEqual({ all: 4, server: 1, browser: 0, sound: 1, slow: 1, job: 1 });
    expect((await listErrors({ kind: "sound" })).items.map((item) => item.code)).toEqual([sound]);
    expect((await listErrors({ kind: "slow" })).items.map((item) => item.code)).toEqual([slow]);
    expect((await listErrors({ kind: "job" })).items.map((item) => [item.code, item.kind])).toEqual([[job, "job"]]);
    expect((await listErrors({ kind: "server" })).items.map((item) => item.code)).toEqual([server]);
    // The same failure on another item is the same problem.
    expect(await logError("job machine-voice", new Error("Machine voice failed for word:873: piper exited"))).toBe(job);
  });

  it("copies only what was not copied yet, and an error seen again after a copy comes back", async () => {
    const old = await logError("session.answer", new Error("old"));
    const later = await logError("browser /learn/fr", new Error("later"));
    expect(await pendingErrorCount()).toBe(2);
    let pending = await pendingErrors();
    expect(pending.items.map((item) => [item.code, item.fresh, item.copiedAt])).toEqual([
      [later, 1, null],
      [old, 1, null],
    ]);
    expect(pending.more).toBe(0);

    expect(await markErrorsCopied(pending.items.map((item) => item.code), pending.until!)).toBe(2);
    expect(await pendingErrorCount()).toBe(0);
    expect((await pendingErrors()).items).toEqual([]);
    expect((await listErrors({})).items.every((item) => item.fresh === 0 && item.copiedAt !== null)).toBe(true);

    // Not fixed: it happens again and waits for the next copy, with the time it was last copied.
    await new Promise((resolve) => setTimeout(resolve, 5));
    await logError("session.answer", new Error("old"));
    pending = await pendingErrors();
    expect(pending.items.map((item) => [item.code, item.count, item.fresh])).toEqual([[old, 2, 1]]);
    expect(pending.items[0].copiedAt).toBeInstanceOf(Date);

    // A repeat after the copied page was drawn is not marked by that copy.
    const until = pending.until!;
    await new Promise((resolve) => setTimeout(resolve, 5));
    await logError("session.answer", new Error("old"));
    expect(await markErrorsCopied([old], until)).toBe(1);
    expect((await pendingErrors()).items.map((item) => [item.code, item.fresh])).toEqual([[old, 1]]);
  });

  it("takes at most a page of errors in one copy and says how many wait", async () => {
    for (let index = 0; index < 5; index++) await logError(`route /api/y${String.fromCharCode(97 + index)}`, new Error("failed"));
    const pending = await pendingErrors(3);
    expect([pending.items.length, pending.more]).toEqual([3, 2]);
  });

  it("pages through many different errors", async () => {
    for (let index = 0; index < 23; index++) await logError(`route /api/x${String.fromCharCode(97 + index)}`, new Error("failed"));
    const second = await listErrors({ page: 2 });
    expect([second.total, second.pages, second.page, second.items.length]).toEqual([23, 2, 2, 3]);
    expect((await listErrors({ page: 9 })).page).toBe(2);
  });
});

describe("POST /api/errors: errors in the browser", () => {
  const post = async (body: string) => {
    const { POST } = await import("@/app/api/errors/route");
    return POST(new Request("http://localhost/api/errors", { method: "POST", body, headers: { "content-type": "application/json" } }));
  };

  it("stores the error and answers with its code", async () => {
    const response = await post(
      JSON.stringify({ message: "audio.duration is not a function", stack: "TypeError: audio.duration is not a function\n    at play", where: "/admin/audio" }),
    );
    const { code } = await response.json();
    expect(response.status).toBe(200);
    expect(code).toBe(errorCode(errorSeed("browser /admin/audio", "audio.duration is not a function")));
    expect((await rows())[0]).toMatchObject({ id: code, where: "browser /admin/audio", user_id: null });
  });

  it("stores a sound or slowness problem under its own kind, and any other kind as a browser error", async () => {
    await post(JSON.stringify({ kind: "sound", message: "The phone's voice failed (synthesis-failed)", where: "/learn/fr/session" }));
    await post(JSON.stringify({ kind: "slow", message: "The page took 8.2 s to open", stack: "server answered after 6.1 s", where: "/learn/fr" }));
    await post(JSON.stringify({ kind: "toString", message: "odd", where: "/x" }));
    const stored = await rows();
    expect(stored.map((row) => row.where)).toEqual(["sound /learn/fr/session", "slow /learn/fr", "browser /x"]);
    expect(stored[1].stack).toBe("server answered after 6.1 s");
  });

  it("refuses an empty or broken report, and too many from one address", async () => {
    expect((await post("not json")).status).toBe(400);
    expect((await post(JSON.stringify({ message: " " }))).status).toBe(400);
    expect((await post("x".repeat(30_000))).status).toBe(413);
    const statuses: number[] = [];
    for (let index = 0; index < 41; index++) statuses.push((await post(JSON.stringify({ message: `loop ${index}`, where: "/" }))).status);
    // Four reports came from the tests above: the 40th of this address in ten minutes is the last let in.
    expect(statuses.filter((status) => status === 429)).toHaveLength(5);
    expect(await testDb.errorLog.count()).toBe(36);
  });
});
