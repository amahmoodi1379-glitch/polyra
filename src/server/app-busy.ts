import { closeSync, openSync, statSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * The app tells the machine-voice generator, which runs beside it on the same small server, that people are using it
 * (DECISIONS.md 5 Dec 2026): a file in the temp folder whose time is renewed while the app works. While it is fresh the
 * generator waits a little before each file, so learners and the panel get the processor first.
 */
const MARK = join(tmpdir(), "polyra-app-busy");
/** The file is written at most this often, however many queries the app sends. */
const TOUCH_EVERY_MS = 2_000;
let touchedAt = 0;

/** Called for every query of the running app; writes the file at most every two seconds. */
export function noteAppBusy(now = Date.now()) {
  if (now - touchedAt < TOUCH_EVERY_MS) return;
  touchedAt = now;
  const time = new Date(now);
  try {
    utimesSync(MARK, time, time);
  } catch {
    try {
      closeSync(openSync(MARK, "a"));
      utimesSync(MARK, time, time);
    } catch {
      // A temp folder that cannot be written: the generator never waits.
    }
  }
}

/** How long ago the app last worked; Infinity when it never did on this server. */
export function appBusyAgo(now = Date.now()): number {
  try {
    return now - statSync(MARK).mtimeMs;
  } catch {
    return Infinity;
  }
}

/** The app counts as busy for this long after its last query. */
export const BUSY_MS = 10_000;

/**
 * For background work beside the app (the machine voice, the start-up content load): waits while the app is busy, at
 * most `maxMs`, so people get the processor and the database first, and the work still goes on when the app is busy
 * all day.
 */
export async function waitForQuiet(maxMs: number, stop: () => boolean = () => false): Promise<void> {
  const started = Date.now();
  while (!stop() && appBusyAgo() < BUSY_MS && Date.now() - started < maxMs) await new Promise((resolve) => setTimeout(resolve, 1_000));
}

/**
 * Holding the machine voice's Piper (SIGSTOP) while people use the app (DECISIONS.md 6 Dec 2026): on a small share of the
 * processor even the lowest priority still lets Piper use up the share at the start of each tenth of a second, so a page
 * waited for the next one. Held, Piper uses nothing; it is let go as soon as the app is quiet, and after `holdMaxMs` held
 * it runs `runMs` anyway, so the voice still goes on when the app is busy all day.
 */
export const HOLD_LIMITS = { busyMs: 3_000, holdMaxMs: 10_000, runMs: 5_000 };
export type Hold = { held: boolean; since: number; forced: boolean };

/** The hold after one look: `busyAgo` is how long ago the app last worked (appBusyAgo). */
export function nextHold(state: Hold, now: number, busyAgo: number, limits = HOLD_LIMITS): Hold {
  const busy = busyAgo < limits.busyMs;
  if (state.held) {
    if (!busy) return { held: false, since: now, forced: false };
    return now - state.since >= limits.holdMaxMs ? { held: false, since: now, forced: true } : state;
  }
  if (!busy) return state.forced ? { held: false, since: state.since, forced: false } : state;
  if (state.forced && now - state.since < limits.runMs) return state;
  return { held: true, since: now, forced: false };
}
