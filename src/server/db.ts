import { getHeapStatistics } from "node:v8";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { errorSeed } from "@/lib/error-code";
import { noteAppBusy } from "./app-busy";
import { ProcessorWatch, serviceMemory } from "./server-facts";
import { LoopWatch, reportSlow, windowOf, type DatabaseActivity, type SlowQuery } from "./slow-queries";

/**
 * One Prisma client per server process, kept on globalThis: in development Next.js reloads modules on every edit, and
 * in production it gives the pages, the API routes and the start-up hook their own copy of this module, each of which
 * would open its own connection pool.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** A query of the running app that takes longer than this goes to «خطاها» under «کندی» (PRD §15.9). */
export const SLOW_QUERY_MS = 1500;
/** The same slow query, or the same kind of stall, is written at most once in this time, so a slow page does not fill the list. */
const SLOW_QUERY_EVERY_MS = 10 * 60_000;
/** Slow queries this close together are one moment of the server (src/server/slow-queries.ts)… */
const SLOW_GROUP_MS = 3_000;
/** …and a moment that goes on is written after this long anyway. */
const SLOW_GROUP_MAX_MS = 20_000;
const slowSeen = new Map<string, number>();

/** The query with its parameter lists folded, so `IN ($1,$2,$3)` and `IN ($1,$2)` count as one query. */
export const queryShape = (sql: string) =>
  sql
    .replace(/\$\d+(\s*,\s*\$\d+)*/g, "$n")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Connections of each process to the database. An idle one is kept a minute (pg's default is ten seconds), so a
 * process that rests between pieces of work, like the machine voice, does not sign in to the database again each time;
 * idle ones never keep a script from ending.
 */
const POOL = { max: 10, idleTimeoutMillis: 60_000, allowExitOnIdle: true };
/**
 * The name the running app's connections carry in the database (pg_stat_activity). Scripts take theirs from `PGAPPNAME`
 * (the content load and the machine voice set it), so a slow moment can say whose query the database was running.
 */
export const APP_DB_NAME = "polyra-app";

const loop = new LoopWatch();
const processor = new ProcessorWatch();
let group: SlowQuery[] = [];
let groupTimer: ReturnType<typeof setTimeout> | null = null;
/** What the database was running when the first slow query of the current group came back. */
let groupActivity: Promise<DatabaseActivity[] | null> | null = null;

function seenRecently(key: string, now: number) {
  const last = slowSeen.get(key);
  if (last !== undefined && now - last < SLOW_QUERY_EVERY_MS) return true;
  if (slowSeen.size > 500) slowSeen.clear();
  slowSeen.set(key, now);
  return false;
}

/** The pool the adapter made, once it has: its count of queries waiting for a connection. */
type PoolView = { waitingCount: number };
let poolView: PoolView | null = null;

async function writeGroup() {
  const queries = group;
  group = [];
  groupTimer = null;
  if (queries.length === 0) return;
  const activity = groupActivity;
  groupActivity = null;
  const { from, to } = windowOf(queries);
  const memory = process.memoryUsage();
  const { contentReadsBetween } = await import("@/server/learn/content");
  const now = Date.now();
  const reports = reportSlow(queries, {
    blockedMs: loop.blockedBetween(from, to),
    uptimeSec: process.uptime(),
    heapMb: Math.round(memory.heapUsed / 1e6),
    heapLimitMb: Math.round(getHeapStatistics().heap_size_limit / 1e6),
    connections: POOL.max,
    processor: processor.between(from),
    memory: serviceMemory(),
    reads: contentReadsBetween(from, to).map((read) => ({ key: read.key, reason: read.reason, ms: (read.endedAt ?? now) - read.startedAt, running: read.endedAt === null })),
    activity: activity ? await activity.catch(() => null) : null,
  });
  const { logError } = await import("@/server/errors");
  for (const report of reports) {
    if (report.kind === "query") {
      const { shape, ms } = report.query;
      if (seenRecently(shape, now)) continue;
      const error = new Error(`A database query took ${(ms / 1000).toFixed(1)} s: ${shape.slice(0, 240)}`);
      error.stack = `${shape.slice(0, 7000)}\n\n${report.note}`;
      await logError("slow database", error, { seed: errorSeed("slow database", shape.slice(0, 2000)) });
    } else {
      if (seenRecently(`busy:${report.cause}`, now)) continue;
      const error = new Error(report.message);
      error.stack = report.details;
      // One code for each kind of stall, so «خطاها» counts how often it happens.
      await logError("slow server", error, { seed: errorSeed("slow server", report.cause) });
    }
  }
}

/** The other queries the database is running now, oldest first (one small look at pg_stat_activity). */
async function databaseActivity(): Promise<DatabaseActivity[]> {
  const rows = await db.$queryRaw<{ app: string; state: string; wait: string | null; running_ms: number; query: string }[]>`
    SELECT application_name AS app, coalesce(state, '') AS state, wait_event_type || ':' || wait_event AS wait,
      (extract(epoch FROM clock_timestamp() - query_start) * 1000)::int AS running_ms, left(query, 300) AS query
    FROM pg_stat_activity
    WHERE datname = current_database() AND pid <> pg_backend_pid() AND state IS NOT NULL AND state <> 'idle'
    ORDER BY query_start LIMIT 8`;
  return rows.map((row) => ({ app: row.app, state: row.state, wait: row.wait, runningMs: Number(row.running_ms), query: row.query }));
}

function noteSlowQuery(sql: string, ms: number) {
  // Writing to error_log is itself a query: never report it, or one slow write would report itself (the «خطاها» page
  // reads it with its own queries, which are reported like any other). Nor the look at what the database runs.
  if (sql.includes('"error_log"') || sql.includes("pg_stat_activity")) return;
  const now = Date.now();
  if (group.length === 0) groupActivity = databaseActivity().catch(() => null);
  group.push({ shape: queryShape(sql), ms, endedAt: now, waiting: poolView?.waitingCount ?? 0 });
  if (groupTimer) clearTimeout(groupTimer);
  const wait = now - group[0].endedAt >= SLOW_GROUP_MAX_MS ? 0 : SLOW_GROUP_MS;
  groupTimer = setTimeout(() => void writeGroup().catch(() => undefined), wait);
  groupTimer.unref?.();
}

/** The app's processor held up this long within `STALL_WINDOW_MS` is a slow moment even when no query was slow. */
const STALL_MS = 2_000;
const STALL_WINDOW_MS = 10_000;

/**
 * Looks every few seconds at how long the app could not run: a stall without a slow query (pages and answers wait just
 * the same) goes to «خطاها» with the same facts as a slow query would.
 */
function watchStalls() {
  let lastReport = 0;
  const timer = setInterval(() => {
    const now = Date.now();
    if (group.length > 0 || now - lastReport < STALL_WINDOW_MS) return;
    const blocked = loop.blockedBetween(now - STALL_WINDOW_MS, now);
    if (blocked < STALL_MS) return;
    lastReport = now;
    void writeStall(now - STALL_WINDOW_MS, now, blocked).catch(() => undefined);
  }, 5_000);
  timer.unref?.();
}

async function writeStall(from: number, to: number, blockedMs: number) {
  const { contentReadsBetween } = await import("@/server/learn/content");
  // Reading every language once after a start holds the app up as expected; only a stall after that is news.
  if (contentReadsBetween(from, to).some((read) => read.reason === "start")) return;
  if (seenRecently("stall", to)) return;
  const memory = process.memoryUsage();
  const { factLines } = await import("./slow-queries");
  const context = {
    blockedMs,
    uptimeSec: process.uptime(),
    heapMb: Math.round(memory.heapUsed / 1e6),
    heapLimitMb: Math.round(getHeapStatistics().heap_size_limit / 1e6),
    connections: POOL.max,
    processor: processor.between(from),
    memory: serviceMemory(),
    reads: contentReadsBetween(from, to).map((read) => ({ key: read.key, reason: read.reason, ms: (read.endedAt ?? to) - read.startedAt, running: read.endedAt === null })),
    activity: await databaseActivity().catch(() => null),
  };
  const cpu = context.processor;
  const why =
    cpu && cpu.appMs < 0.5 * blockedMs
      ? `It used only ${(cpu.appMs / 1000).toFixed(1)} s of processor itself: other work on the service, or the host, took the processor.`
      : "It was busy with its own work.";
  const error = new Error(`The app could not run for ${(blockedMs / 1000).toFixed(1)} s of ${STALL_WINDOW_MS / 1000} s`);
  error.stack = [why, `App running for ${Math.round(context.uptimeSec / 60)} min; memory ${context.heapMb} of ${context.heapLimitMb} MB.`, ...factLines(context)].join("\n");
  const { logError } = await import("@/server/errors");
  await logError("slow server", error, { seed: errorSeed("slow server", "stall") });
}

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  // The adapter makes the pool from this configuration with its own copy of pg (a pool made here is not one to the
  // adapter once Next.js has bundled it, and it then made a pool with pg's defaults).
  const app = process.env.NEXT_RUNTIME === "nodejs";
  const adapter = new PrismaPg({ connectionString, ...POOL, ...(app ? { application_name: APP_DB_NAME } : {}) });
  // Only the running app watches its queries; scripts (the content loader, the simulator, the machine voice) and tests do not.
  if (!app) return new PrismaClient({ adapter });
  loop.start();
  processor.start();
  watchStalls();
  // Keeps a view of the pool the adapter makes, for the slow-query lines (how many queries waited for a connection).
  const connect = adapter.connect.bind(adapter);
  adapter.connect = async () => {
    const connected = await connect();
    poolView = connected.underlyingDriver();
    return connected;
  };
  const client = new PrismaClient({ adapter, log: [{ emit: "event", level: "query" }] });
  client.$on("query", (event) => {
    // The machine voice waits while the app works (src/server/app-busy.ts).
    noteAppBusy();
    if (event.duration >= SLOW_QUERY_MS) noteSlowQuery(event.query, event.duration);
  });
  return client as unknown as PrismaClient;
}

export const db = globalForPrisma.prisma ?? createClient();

globalForPrisma.prisma = db;
