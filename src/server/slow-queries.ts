/**
 * Slow database queries of the running app, made into lines of «خطاها» (PRD §15.9, «کندی»). A query's time is measured
 * around the whole call, so it also holds the wait for a free connection and any time the app's own processor was busy
 * with something else. On 3–5 Dec 2026 one such stall showed up as forty separate "slow queries", some as plain as one
 * user's row, and each pointed away from the cause. So the slow queries of a few seconds are taken together and said
 * once, with what held them up (DECISIONS.md 5 Dec 2026).
 */

import type { ProcessorReport } from "./server-facts";

export type SlowQuery = { shape: string; ms: number; endedAt: number; waiting: number };

/** What held a group of slow queries up. */
export type SlowCause = "processor" | "connections" | "database";

export type SlowReport =
  | { kind: "query"; query: SlowQuery; cause: SlowCause; note: string }
  | { kind: "busy"; cause: SlowCause; message: string; details: string };

/** Different queries slow at the same moment: then it is the server, not one query. */
export const BUSY_SHAPES = 3;

export type SlowContext = {
  /** How long the app's processor could not run during the slow queries (from the event-loop watch). */
  blockedMs: number;
  /** How long the app process has been running. */
  uptimeSec: number;
  heapMb: number;
  heapLimitMb: number;
  /** Connections to the database: in the pool, and the most queries seen waiting for one. */
  connections: number;
  /** Who used the processor meanwhile (src/server/server-facts.ts). */
  processor?: ProcessorReport | null;
  /** The whole service's memory. */
  memory?: { usedMb: number; limitMb: number | null } | null;
  /** The app's reads of the learner content that overlapped the moment (src/server/learn/content.ts). */
  reads?: { key: string; reason: string; ms: number; running: boolean }[];
  /** What the database was running when the first slow query of the moment came back. */
  activity?: DatabaseActivity[] | null;
};

/** One query the database was running, from pg_stat_activity. */
export type DatabaseActivity = { app: string; state: string; wait: string | null; runningMs: number; query: string };

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** Lines on who used the processor and memory, what the app was reading and what the database was running. */
export function factLines(context: SlowContext): string[] {
  const lines: string[] = [];
  const cpu = context.processor;
  if (cpu) {
    const limit =
      cpu.limit === null
        ? `has no processor limit (${cpu.visible} visible)`
        : `may use ${cpu.limit.toFixed(2).replace(/\.?0+$/, "")} of ${cpu.visible} visible processors`;
    const parts = [`app ${seconds(cpu.appMs)}`, ...cpu.others.filter((other) => other.ms >= 50).map((other) => `${other.name} ${seconds(other.ms)}`)];
    let line = `Processor in these ${seconds(cpu.spanMs)}: the service ${limit}; used ${parts.join(", ")}`;
    if (cpu.serviceMs !== null) line += ` (the whole service ${seconds(cpu.serviceMs)})`;
    if (cpu.periods) {
      const { all, held, periodMs } = cpu.periods;
      const each = periodMs ? ` of ${seconds(periodMs)}` : "";
      line +=
        held > 0
          ? `; the service used up its share in ${held} of ${all} periods${each} (${Math.round((100 * held) / all)}%) and waited for the next`
          : `; it never used up its share (${all} periods${each})`;
    }
    lines.push(`${line}.`);
  }
  if (context.memory)
    lines.push(`Service memory in use (files kept in memory included): ${context.memory.usedMb}${context.memory.limitMb ? ` of ${context.memory.limitMb}` : ""} MB.`);
  for (const read of context.reads ?? []) lines.push(`The app was reading the ${read.key} content (${read.reason}): ${seconds(read.ms)}${read.running ? " so far" : ""}.`);
  if (context.activity) {
    if (context.activity.length === 0) lines.push("The database was running nothing else at that moment.");
    else {
      lines.push("The database was running:");
      for (const one of context.activity) lines.push(`  ${seconds(one.runningMs)}  ${one.app || "?"}  ${one.state}${one.wait ? ` (waiting: ${one.wait})` : ""}  ${one.query.replace(/\s+/g, " ").slice(0, 160)}`);
    }
  }
  return lines;
}

/** The window the queries ran in: from the earliest start to the last end. */
export function windowOf(queries: SlowQuery[]): { from: number; to: number } {
  return { from: Math.min(...queries.map((query) => query.endedAt - query.ms)), to: Math.max(...queries.map((query) => query.endedAt)) };
}

export function causeOf(queries: SlowQuery[], blockedMs: number): SlowCause {
  const { from, to } = windowOf(queries);
  if (blockedMs >= 0.5 * Math.max(1, to - from)) return "processor";
  if (queries.some((query) => query.waiting > 0)) return "connections";
  return "database";
}

function causeLine(cause: SlowCause, context: SlowContext, waiting: number): string {
  switch (cause) {
    case "processor": {
      const cpu = context.processor;
      // The app could not run: it either worked itself (its own processor time) or waited for processor others used.
      if (cpu && cpu.appMs < 0.5 * context.blockedMs)
        return `The app could not run for ${seconds(context.blockedMs)} of it but used only ${seconds(cpu.appMs)} of processor itself: other work on the service, or the host, took the processor.`;
      return `The app's own processor was busy for ${seconds(context.blockedMs)} of it, so the database was not the slow part: something long ran in the app at the same time, or the server has too little processor.`;
    }
    case "connections":
      return `All ${context.connections} connections to the database were in use and up to ${waiting} queries waited for one.`;
    case "database":
      return "The database itself answered slowly: it was busy with other work at the same time, or it is too small.";
  }
}

/** The server's state, for the copy Claude Code reads. */
const stateLine = (context: SlowContext) =>
  `App running for ${context.uptimeSec < 120 ? `${Math.round(context.uptimeSec)} s (it had just started)` : `${Math.round(context.uptimeSec / 60)} min`}; memory ${context.heapMb} of ${context.heapLimitMb} MB.`;

/**
 * The lines one group of slow queries makes: each query on its own when one or two were slow and the database is to
 * blame; otherwise one line for the whole group, named by its cause, so every stall of that kind counts as one entry.
 */
export function reportSlow(queries: SlowQuery[], context: SlowContext): SlowReport[] {
  if (queries.length === 0) return [];
  const cause = causeOf(queries, context.blockedMs);
  const waiting = Math.max(...queries.map((query) => query.waiting));
  const shapes = [...new Set(queries.map((query) => query.shape))];
  if (cause === "database" && shapes.length < BUSY_SHAPES) {
    const note = [causeLine(cause, context, waiting), stateLine(context), ...factLines(context)].join("\n");
    return shapes.map((shape) => ({ kind: "query", query: queries.filter((query) => query.shape === shape).sort((a, b) => b.ms - a.ms)[0], cause, note }));
  }
  const longest = Math.max(...queries.map((query) => query.ms));
  const { from, to } = windowOf(queries);
  const message =
    cause === "processor"
      ? `The server was too busy to answer for ${seconds(to - from)}: ${queries.length} database queries waited up to ${seconds(longest)}`
      : cause === "connections"
        ? `The app ran out of database connections for ${seconds(to - from)}: ${queries.length} queries waited up to ${seconds(longest)}`
        : `The database was slow for ${seconds(to - from)}: ${queries.length} queries took up to ${seconds(longest)}`;
  const listed = shapes
    .map((shape) => queries.filter((query) => query.shape === shape).sort((a, b) => b.ms - a.ms)[0])
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 12)
    .map((query) => `${seconds(query.ms)}  ${query.shape.slice(0, 200)}`);
  const details = [causeLine(cause, context, waiting), stateLine(context), ...factLines(context), "", "The slowest queries of that moment:", ...listed, ...(shapes.length > 12 ? [`… and ${shapes.length - 12} more`] : [])].join(
    "\n",
  );
  return [{ kind: "busy", cause, message, details }];
}

/**
 * Watches how long the app's processor is held up: a timer that should fire every `everyMs` notes how late it was.
 * The sum of those delays in a stretch of time is how long nothing else could run in it.
 */
export class LoopWatch {
  private readonly at: number[] = [];
  private readonly late: number[] = [];
  private expected = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly everyMs = 100,
    private readonly keepMs = 5 * 60_000,
  ) {}

  start(now: () => number = Date.now) {
    if (this.timer) return;
    this.expected = now() + this.everyMs;
    this.timer = setInterval(() => this.tick(now()), this.everyMs);
    this.timer.unref?.();
  }

  /** One firing of the timer at `time` (exported for tests). */
  tick(time: number) {
    const late = Math.max(0, time - this.expected);
    this.expected = time + this.everyMs;
    if (late < 20) return;
    this.at.push(time);
    this.late.push(late);
    while (this.at.length > 0 && time - this.at[0] > this.keepMs) {
      this.at.shift();
      this.late.shift();
    }
  }

  /** How long the processor was held up between `from` and `to`: delays of the firings in that stretch, cut to it. */
  blockedBetween(from: number, to: number): number {
    let total = 0;
    for (let i = 0; i < this.at.length; i++) {
      const end = this.at[i];
      const start = end - this.late[i];
      total += Math.max(0, Math.min(end, to) - Math.max(start, from));
    }
    return total;
  }
}
