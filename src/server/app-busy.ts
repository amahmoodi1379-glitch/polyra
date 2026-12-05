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
