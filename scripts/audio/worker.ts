import "dotenv/config";
import { hostname } from "node:os";
import { allVoices } from "@/lib/audio/voices";
import { appBusyAgo, nextHold, waitForQuiet, type Hold } from "@/server/app-busy";
import { checkSoundFiles, diskCheckText } from "@/server/content/audio/disk-check";
import { MachineGenerator } from "@/server/content/audio/generate";
import { releaseLease } from "@/server/content/audio/machine";
import { db } from "@/server/db";
import { logError } from "@/server/errors";
import { missingParts, modelPath, piperBin, VoicePool } from "./piper";

/**
 * The machine-voice generator (DECISIONS.md, 18 Nov 2026): runs beside the app on the server
 * (docker-entrypoint.sh starts it on one processor with the lowest CPU and disk priority), one file at a time, and
 * fills every approved or published word, sentence, text and phonics item with our own Piper voices.
 * `npm run audio` runs it on a developer's machine; `-- --once` stops when nothing is left.
 */

const IDLE_MS = 60_000;
/**
 * After each file, rest a tenth of the time it took. Until 6 Dec 2026 it rested as long as it took, to leave the app half
 * the processor; now the app comes first anyway (the same processor at the lowest priority, Piper held while the app
 * works, onnxruntime on one thread), so the rest only slowed the voice down (DECISIONS.md 6 Dec 2026).
 */
const REST = 0.1;
/** A voice not used for this long is closed, to give its memory back. */
const CLOSE_AFTER_MS = 2 * 60_000;
/**
 * While the app is busy (someone is learning or in the panel), each file and each look at the list waits for a quiet
 * moment, at most `BUSY_WAIT_MS`: people get the server's processor and database first, and the voice still goes on
 * slowly when the app is busy all day (DECISIONS.md 5 Dec 2026).
 */
const BUSY_WAIT_MS = 20_000;
/** How often the generator looks whether the app is busy, to hold Piper or let it go (`nextHold`). */
const HOLD_LOOK_MS = 250;
/** The whole to-do list is read again after this long even when the content did not change (a file taken out by hand). */
const LIST_FRESH_MS = 15 * 60_000;
/** The machine voice's connections carry this name in the database, so a slow moment of the app can name it. */
process.env.PGAPPNAME ??= "polyra-voice";

const sleep = (ms: number, stop: () => boolean) =>
  new Promise<void>((resolve) => {
    const started = Date.now();
    const tick = setInterval(() => {
      if (stop() || Date.now() - started >= ms) {
        clearInterval(tick);
        resolve();
      }
    }, 500);
  });

async function main() {
  const once = process.argv.includes("--once");
  const owner = `${hostname()}:${process.pid}`;
  let stopping = false;
  const stop = () => stopping;
  for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => (stopping = true));

  const missing = missingParts(allVoices);
  // Without the program no voice speaks; without a model only that voice is silent.
  const noProgram = missing.includes(piperBin());
  const silent = new Set(allVoices.filter((voice) => noProgram || missing.some((part) => part.startsWith(modelPath(voice)))).map((voice) => voice.id));
  if (missing.length > 0) {
    console.warn(`Machine voice: not found: ${missing.join(", ")}`);
    // Without these, items get no machine voice and learners hear the phone's voice, or nothing.
    await logError("job machine-voice", new Error(`Machine voice: parts not found, so ${noProgram ? "no voice" : "some voices"} can speak: ${missing.join(", ")}`));
  }

  // Sound files the database lists but the disk lacks are marked stale first, so they are made again (DECISIONS.md 6 Dec 2026).
  const disk = await checkSoundFiles({ pause: () => waitForQuiet(BUSY_WAIT_MS, stop), stop }).catch(async (error) => {
    await logError("job machine-voice", error);
    return null;
  });
  if (disk) {
    console.log(`Machine voice: ${disk.checked} sound files looked at, ${disk.missing.length} missing on the disk.`);
    const text = diskCheckText(disk);
    if (text) await logError("job machine-voice", new Error(text));
  }

  const pool = new VoicePool();
  const generator = new MachineGenerator(owner, async (voice, line) => (await pool.get(voice)).say(line), {
    rest: REST,
    silent,
    missing,
    // One entry per kind of failure (the item's id is left out of the code), with the item in the message.
    pause: () => waitForQuiet(BUSY_WAIT_MS, stop),
    listFreshMs: LIST_FRESH_MS,
    onError: async (job, error) => {
      const failure = error instanceof Error ? error : new Error(String(error));
      const wrapped = new Error(`Machine voice failed for ${job.key}: ${failure.message}`);
      wrapped.stack = failure.stack ?? wrapped.message;
      await logError("job machine-voice", wrapped);
    },
  });

  // Piper is held while people use the app (and let go at least every few seconds), looked at four times a second.
  let hold: Hold = { held: false, since: Date.now(), forced: false };
  const holdWatch = setInterval(() => {
    const next = nextHold(hold, Date.now(), appBusyAgo());
    if (next.held !== hold.held) pool.hold(next.held);
    hold = next;
  }, HOLD_LOOK_MS);
  // A held Piper left behind would wait for good: it is let go whatever way the generator stops.
  process.on("exit", () => pool.hold(false));

  let idleSince = Date.now();
  while (!stopping) {
    const result = await generator.pass(stop).catch(async (error) => {
      await logError("job machine-voice", error);
      return null;
    });
    if (result && result.made + result.failed > 0) {
      idleSince = Date.now();
      console.log(`Machine voice: ${result.made} made, ${result.failed} failed, ${result.left} left.`);
      continue;
    }
    if (Date.now() - idleSince > CLOSE_AFTER_MS) pool.close();
    if (once && result?.held) break;
    await sleep(IDLE_MS, stop);
  }
  clearInterval(holdWatch);
  pool.close();
  await releaseLease(owner).catch(() => undefined);
  await db.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await logError("job machine-voice", error).catch(() => undefined);
  process.exitCode = 1;
});
