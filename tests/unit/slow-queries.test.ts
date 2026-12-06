import { describe, expect, it } from "vitest";
import { causeOf, factLines, LoopWatch, reportSlow, type SlowContext, type SlowQuery } from "@/server/slow-queries";

/** Slow queries of the running app go to «خطاها» as one line per stall, with what held them up (DECISIONS.md 5 Dec 2026). */

const context: SlowContext = { blockedMs: 0, uptimeSec: 3600, heapMb: 300, heapLimitMb: 768, connections: 10 };
const query = (shape: string, ms: number, endedAt = 10_000, waiting = 0): SlowQuery => ({ shape, ms, endedAt, waiting });

describe("slow queries in «خطاها»", () => {
  it("names one or two slow queries on their own when the database was the slow part", () => {
    const reports = reportSlow([query("SELECT a", 2000), query("SELECT a", 1600), query("SELECT b", 1800)], context);
    expect(reports.map((report) => report.kind)).toEqual(["query", "query"]);
    expect(reports[0]).toMatchObject({ kind: "query", cause: "database", query: { shape: "SELECT a", ms: 2000 } });
    expect(reports[0].kind === "query" && reports[0].note).toContain("The database itself answered slowly");
  });

  it("says once that the server was busy when its own processor held the queries up", () => {
    const queries = [query("SELECT user", 3600, 10_000), query("SELECT plan WHERE 1=0", 1900, 9_900), query("SELECT item_state", 3200, 10_000)];
    const reports = reportSlow(queries, { ...context, blockedMs: 3000, uptimeSec: 40 });
    expect(reports).toHaveLength(1);
    const [report] = reports;
    expect(report).toMatchObject({ kind: "busy", cause: "processor" });
    expect(report.kind === "busy" && report.message).toBe("The server was too busy to answer for 3.6 s: 3 database queries waited up to 3.6 s");
    expect(report.kind === "busy" && report.details).toContain("it had just started");
    expect(report.kind === "busy" && report.details).toContain("3.6 s  SELECT user");
  });

  it("tells connections that ran out from a database that was slow", () => {
    expect(causeOf([query("a", 2000, 10_000, 4)], 100)).toBe("connections");
    expect(causeOf([query("a", 2000, 10_000, 0)], 100)).toBe("database");
    expect(causeOf([query("a", 2000, 10_000, 4)], 1500)).toBe("processor");
    // Three different queries slow at once are one entry even when the database is to blame.
    const reports = reportSlow([query("a", 2000), query("b", 2000), query("c", 2000)], context);
    expect(reports).toEqual([expect.objectContaining({ kind: "busy", cause: "database", message: "The database was slow for 2.0 s: 3 queries took up to 2.0 s" })]);
  });
});

describe("the processor watch", () => {
  it("adds up how long its timer was held up inside a stretch of time", () => {
    const watch = new LoopWatch(100);
    // On time, then held up: the firing due at 300 comes at 3,100. Then on time again.
    watch.tick(0);
    watch.tick(100);
    watch.tick(200);
    watch.tick(3_100);
    watch.tick(3_200);
    expect(watch.blockedBetween(0, 10_000)).toBe(2_800);
    expect(watch.blockedBetween(2_000, 2_500)).toBe(500);
    expect(watch.blockedBetween(3_200, 9_000)).toBe(0);
  });
});

describe("what a slow moment says about the server (DECISIONS.md 5 Dec 2026, second look)", () => {
  const processor = { limit: 1, visible: 4, spanMs: 6000, appMs: 400, serviceMs: 5600, periods: { all: 60, held: 42, periodMs: 100 }, others: [{ name: "machine voice", ms: 300 }, { name: "Piper", ms: 4900 }] };

  it("names who used the processor, the content the app was reading and what the database ran", () => {
    const lines = factLines({
      ...context,
      blockedMs: 4000,
      processor,
      memory: { usedMb: 1400, limitMb: 2048 },
      reads: [{ key: "fr:public:", reason: "content changed, version 85 to 86", ms: 6200, running: false }],
      activity: [{ app: "polyra-voice", state: "active", wait: null, runningMs: 4100, query: "SELECT t.id, t.language FROM word t" }],
    });
    expect(lines[0]).toBe(
      "Processor in these 6.0 s: the service may use 1 of 4 visible processors; used app 0.4 s, machine voice 0.3 s, Piper 4.9 s (the whole service 5.6 s); the service used up its share in 42 of 60 periods of 0.1 s (70%) and waited for the next.",
    );
    expect(lines).toContain("Service memory in use (files kept in memory included): 1400 of 2048 MB.");
    expect(lines).toContain("The app was reading the fr:public: content (content changed, version 85 to 86): 6.2 s.");
    expect(lines).toContain("  4.1 s  polyra-voice  active  SELECT t.id, t.language FROM word t");
  });

  it("says when the app could not run although it hardly used the processor itself", () => {
    const queries = [query("SELECT user", 3600, 10_000), query("SELECT a", 1900, 9_900), query("SELECT b", 3200, 10_000)];
    const [report] = reportSlow(queries, { ...context, blockedMs: 3000, processor });
    expect(report.kind === "busy" && report.details).toContain("used only 0.4 s of processor itself: other work on the service, or the host, took the processor");
  });
});
