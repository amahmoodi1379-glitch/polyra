import { clientIp, getCurrentUser } from "@/server/auth/session";
import { checkReportedFile } from "@/server/content/audio/check-file";
import { KIND_PREFIX } from "@/server/error-report";
import { logError } from "@/server/errors";

export const dynamic = "force-dynamic";

/** At most this many reports from one address in WINDOW_MS; a page stuck in a loop cannot fill the table. */
const PER_WINDOW = 40;
const WINDOW_MS = 10 * 60_000;
const BODY_MAX = 24_000;
const seen = new Map<string, number[]>();

function allowed(ip: string, now: number) {
  const times = (seen.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);
  if (seen.size > 5000) seen.clear();
  if (times.length >= PER_WINDOW) return false;
  seen.set(ip, [...times, now]);
  return true;
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

/** What a page may report: an error, a sound that did not play, or something too slow. */
const KINDS = { browser: KIND_PREFIX.browser, sound: KIND_PREFIX.sound, slow: KIND_PREFIX.slow } as const;

/**
 * Problems in the learner's or teacher's browser (PRD §15.9): the page sends the kind, the message,
 * the stack (or details) and where it happened, and gets back the short code its error screen shows.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > BODY_MAX) return Response.json({ ok: false }, { status: 413 });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  const message = text(body.message, 2000).trim();
  const where = text(body.where, 300).trim() || "/";
  const prefix = KINDS[(typeof body.kind === "string" && Object.hasOwn(KINDS, body.kind) ? body.kind : "browser") as keyof typeof KINDS];
  if (!message) return Response.json({ ok: false }, { status: 400 });
  if (!allowed(await clientIp(), Date.now())) return Response.json({ ok: false }, { status: 429 });

  const error = new Error(message);
  error.stack = text(body.stack, 12_000) || `${message}\n    (no stack)`;
  // A sound file that did not play: what the server's own copy is like, and a broken one is made again.
  if (prefix === KINDS.sound) {
    const found = await checkReportedFile(error.stack).catch(() => null);
    if (found) error.stack = `${error.stack}\n${found}`;
  }
  const user = await getCurrentUser().catch(() => null);
  const code = await logError(`${prefix}${where}`, error, { userId: user?.id ?? null });
  return Response.json({ ok: true, code });
}
