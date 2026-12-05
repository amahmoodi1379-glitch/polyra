import { db } from "@/server/db";

export const dynamic = "force-dynamic";

/** The longest the check waits for the database before it answers anyway. */
const DATABASE_WAIT_MS = 3_000;

/**
 * For the host's health check: the app runs and the database answers. A database that is only slow still counts as up
 * (DECISIONS.md 5 Dec 2026): a host that restarts the app on a failed check would otherwise restart it in the middle of a
 * busy moment, and the fresh start (content read again, nothing warm) would make the next moment busier still.
 */
export async function GET() {
  const check = db.$queryRaw`SELECT 1`.then(
    () => "up" as const,
    () => "down" as const,
  );
  const state = await Promise.race([check, new Promise<"slow">((resolve) => setTimeout(() => resolve("slow"), DATABASE_WAIT_MS).unref())]);
  if (state === "down") return Response.json({ ok: false }, { status: 503 });
  return Response.json(state === "up" ? { ok: true } : { ok: true, database: "slow" });
}
