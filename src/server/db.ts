import { getHeapStatistics } from "node:v8";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { errorSeed } from "@/lib/error-code";
import { noteAppBusy } from "./app-busy";
import { LoopWatch, reportSlow, windowOf, type SlowQuery } from "./slow-queries";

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

const loop = new LoopWatch();
let group: SlowQuery[] = [];
let groupTimer: ReturnType<typeof setTimeout> | null = null;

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
  const { from, to } = windowOf(queries);
  const memory = process.memoryUsage();
  const reports = reportSlow(queries, {
    blockedMs: loop.blockedBetween(from, to),
    uptimeSec: process.uptime(),
    heapMb: Math.round(memory.heapUsed / 1e6),
    heapLimitMb: Math.round(getHeapStatistics().heap_size_limit / 1e6),
    connections: POOL.max,
  });
  const { logError } = await import("@/server/errors");
  const now = Date.now();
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

function noteSlowQuery(sql: string, ms: number) {
  // Writing to error_log is itself a query: never report it, or one slow write would report itself.
  if (sql.includes('"error_log"')) return;
  const now = Date.now();
  group.push({ shape: queryShape(sql), ms, endedAt: now, waiting: poolView?.waitingCount ?? 0 });
  if (groupTimer) clearTimeout(groupTimer);
  const wait = now - group[0].endedAt >= SLOW_GROUP_MAX_MS ? 0 : SLOW_GROUP_MS;
  groupTimer = setTimeout(() => void writeGroup().catch(() => undefined), wait);
  groupTimer.unref?.();
}

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  // The adapter makes the pool from this configuration with its own copy of pg (a pool made here is not one to the
  // adapter once Next.js has bundled it, and it then made a pool with pg's defaults).
  const adapter = new PrismaPg({ connectionString, ...POOL });
  // Only the running app watches its queries; scripts (the content loader, the simulator, the machine voice) and tests do not.
  if (process.env.NEXT_RUNTIME !== "nodejs") return new PrismaClient({ adapter });
  loop.start();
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
