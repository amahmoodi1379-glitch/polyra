import { readFileSync } from "node:fs";
import { stat } from "node:fs/promises";
import { db } from "@/server/db";
import { MEDIA_PREFIX, mediaFile, storageRoot } from "@/server/storage";

/**
 * Sound files the database lists but the server's disk does not have (DECISIONS.md 6 Dec 2026): a learner then hears the
 * phone's voice, and until now only a learner's report found such a file. At each start the machine voice looks at every
 * sound that is not stale and marks the missing or empty ones stale, so the app stops offering them and the machine voice
 * makes them again. Also says whether the storage folder is on a disk of its own: a folder inside the container loses
 * its files at every deploy.
 */

export type DiskCheck = {
  /** Sounds looked at (every one that was not stale). */
  checked: number;
  /** The ids of the ones whose file was missing or empty, now marked stale. */
  missing: number[];
  /** Of those, the ones a teacher recorded: the machine voice cannot make them again. */
  recorded: number;
  /** The storage folder, and the mounted disk it is on (null: inside the container itself; undefined: unknown). */
  folder: string;
  mount: string | null | undefined;
};

/** `\040` and the like in /proc/self/mountinfo back to the characters. */
const unescapeMount = (text: string) => text.replace(/\\([0-7]{3})/g, (_, octal: string) => String.fromCharCode(parseInt(octal, 8)));

/** The mount point a folder is on, from the text of /proc/self/mountinfo; null when it is on the container's own root. */
export function mountOf(folder: string, mountinfo: string): string | null {
  let best: string | null = null;
  for (const line of mountinfo.split("\n")) {
    const field = line.split(" ")[4];
    if (!field) continue;
    const point = unescapeMount(field);
    if (point === "/" || !(folder === point || folder.startsWith(`${point}/`))) continue;
    if (!best || point.length > best.length) best = point;
  }
  return best;
}

function storageMount(folder: string): string | null | undefined {
  try {
    return mountOf(folder, readFileSync("/proc/self/mountinfo", "utf8"));
  } catch {
    return undefined;
  }
}

async function present(url: string): Promise<boolean> {
  const file = url.startsWith(MEDIA_PREFIX) ? mediaFile(url.slice(MEDIA_PREFIX.length).split("/")) : null;
  if (!file) return true; // An address outside our storage is not ours to judge.
  try {
    const info = await stat(file);
    return info.isFile() && info.size > 0;
  } catch {
    return false;
  }
}

/** Looks at every sound that is not stale, in batches, waiting for a quiet app (`pause`) before each one. */
export async function checkSoundFiles(options: { pause?: () => Promise<void>; batch?: number; stop?: () => boolean } = {}): Promise<DiskCheck> {
  const batch = options.batch ?? 500;
  const folder = storageRoot();
  const result: DiskCheck = { checked: 0, missing: [], recorded: 0, folder, mount: storageMount(folder) };
  let after = 0;
  while (!options.stop?.()) {
    await options.pause?.();
    const rows = await db.audioAsset.findMany({
      where: { stale: false, id: { gt: after } },
      select: { id: true, url: true, source: true },
      orderBy: { id: "asc" },
      take: batch,
    });
    if (rows.length === 0) break;
    after = rows.at(-1)!.id;
    result.checked += rows.length;
    const gone: typeof rows = [];
    for (const row of rows) if (!(await present(row.url))) gone.push(row);
    if (gone.length === 0) continue;
    await db.audioAsset.updateMany({ where: { id: { in: gone.map((row) => row.id) }, stale: false }, data: { stale: true } });
    result.missing.push(...gone.map((row) => row.id));
    result.recorded += gone.filter((row) => row.source !== "tts").length;
  }
  return result;
}

/** The line for «خطاها» when files were missing; null when every file was there. */
export function diskCheckText(check: DiskCheck): string | null {
  if (check.missing.length === 0) return null;
  const where =
    check.mount === undefined
      ? `The storage folder is ${check.folder}.`
      : check.mount === null
        ? `The storage folder ${check.folder} is inside the container, not on a disk of its own, so its files are lost at every deploy: give it a lasting disk (docs/deploy-runflare.md).`
        : check.missing.length === check.checked
          ? `The storage folder ${check.folder} is on its own disk (${check.mount}) and holds none of them: the disk is new or was emptied, so they are made again once.`
          : `The storage folder ${check.folder} is on its own disk (${check.mount}), so the files went missing some other way (a deploy that briefly ran two copies, or files taken out by hand).`;
  const ids = check.missing.slice(0, 20).join(", ") + (check.missing.length > 20 ? ", …" : "");
  const recorded = check.recorded > 0 ? ` ${check.recorded} of them were a teacher's recordings, which only a teacher can give again.` : "";
  return `Machine voice: ${check.missing.length} of ${check.checked} sound files the database lists were not on the server's disk (sounds ${ids}). They are marked stale, so learners hear the phone's voice until the machine voice makes them again.${recorded} ${where}`;
}
