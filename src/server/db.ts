import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { errorSeed } from "@/lib/error-code";

/**
 * One Prisma client per server process, kept on globalThis: in development Next.js reloads modules on every edit, and
 * in production it gives the pages, the API routes and the start-up hook their own copy of this module, each of which
 * would open its own connection pool.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** A query of the running app that takes longer than this goes to «خطاها» under «کندی» (PRD §15.9). */
export const SLOW_QUERY_MS = 1500;
/** The same slow query is written at most once in this time, so a slow page does not fill the list. */
const SLOW_QUERY_EVERY_MS = 10 * 60_000;
const slowSeen = new Map<string, number>();

/** The query with its parameter lists folded, so `IN ($1,$2,$3)` and `IN ($1,$2)` count as one query. */
export const queryShape = (sql: string) =>
  sql
    .replace(/\$\d+(\s*,\s*\$\d+)*/g, "$n")
    .replace(/\s+/g, " ")
    .trim();

async function noteSlowQuery(sql: string, ms: number) {
  // Writing to error_log is itself a query: never report it, or one slow write would report itself.
  if (sql.includes('"error_log"')) return;
  const shape = queryShape(sql);
  const now = Date.now();
  const last = slowSeen.get(shape);
  if (last !== undefined && now - last < SLOW_QUERY_EVERY_MS) return;
  if (slowSeen.size > 500) slowSeen.clear();
  slowSeen.set(shape, now);
  const error = new Error(`A database query took ${(ms / 1000).toFixed(1)} s: ${shape.slice(0, 240)}`);
  error.stack = shape.slice(0, 8000);
  const { logError } = await import("@/server/errors");
  await logError("slow database", error, { seed: errorSeed("slow database", shape.slice(0, 2000)) });
}

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  // Only the running app watches its queries; scripts (the content loader, the simulator) and tests do not.
  if (process.env.NEXT_RUNTIME !== "nodejs") return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString }), log: [{ emit: "event", level: "query" }] });
  client.$on("query", (event) => {
    if (event.duration >= SLOW_QUERY_MS) void noteSlowQuery(event.query, event.duration).catch(() => undefined);
  });
  return client as unknown as PrismaClient;
}

export const db = globalForPrisma.prisma ?? createClient();

globalForPrisma.prisma = db;
