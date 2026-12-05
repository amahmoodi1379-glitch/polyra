import { readMp3 } from "@/lib/audio/mp3";
import { db } from "@/server/db";
import { MEDIA_PREFIX, readMedia } from "@/server/storage";

/** A sound file's address as the player reports it: `/media/audio/<month>/<name>.mp3`. */
const SOUND_ADDRESS = /^\/media\/audio\/[\w-]+\/[\w-]+\.mp3$/;

/**
 * A sound file a browser could not play (PRD §15.9, «صدا»): the server looks at its own copy and says what it found, for
 * the line in «خطاها». A file that is missing or broken on the server is marked stale, so learners get the phone's voice
 * at once and the machine voice makes it again (DECISIONS.md 5 Dec 2026). Returns null when the report names no file.
 */
export async function checkReportedFile(detail: string): Promise<string | null> {
  const address = detail.split("\n", 1)[0]?.trim() ?? "";
  if (!address.startsWith(MEDIA_PREFIX) || !SOUND_ADDRESS.test(address)) return null;
  const asset = await db.audioAsset.findFirst({ where: { url: address }, select: { id: true, stale: true, source: true } });
  const bytes = await readMedia(address);
  const info = bytes && bytes.length > 0 ? readMp3(bytes) : null;
  const problem = !bytes ? "is not on the server's disk" : bytes.length === 0 ? "is empty on the server" : info && !info.ok ? `is not a whole mp3 on the server (${info.reason})` : null;
  if (!asset) return `On the server: no sound row has this address; the file ${problem ?? "is there and plays"}.`;
  if (!problem) {
    const seconds = info?.ok ? ` of ${(info.durationMs / 1000).toFixed(1)} s` : "";
    return `On the server: the file is there and is a whole mp3${seconds}, so the browser could not fetch or play it at that moment (its network, or the server did not answer in time).`;
  }
  if (!asset.stale) await db.audioAsset.update({ where: { id: asset.id }, data: { stale: true } });
  const remade = asset.source === "tts" ? "the machine voice makes it again" : "the machine voice's file or the phone's voice plays instead";
  return `On the server: the file ${problem}. It is marked stale (sound ${asset.id}), so ${remade}.`;
}
