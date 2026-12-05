import { db } from "@/server/db";
import { logChange } from "../library/log";
import { levelChecklist } from "../publish/levels";
import type { Release } from "./release-file";

export { readRelease, RELEASE_FILE, type Release } from "./release-file";

/**
 * Which levels learners can reach, and whether the language shows in the app, come from the code:
 * `content/<language>/release.json` (owner, 3 Dec 2026: content lives in the code and the panel only watches, so
 * nothing in the panel can disagree with it). The loader applies it after every load. A level opens only when its
 * release checklist (PRD §13.5, `levelChecklist`) has nothing blocking; what stops it goes to «خطاها».
 *
 *   { "open": ["A1", "A2", "B1"], "live": true }
 */

export type ReleaseResult = { opened: string[]; closed: string[]; live: { from: boolean; to: boolean } | null; problems: string[] };

/** Makes the database say what the release file says: levels opened from the bottom, closed from the top, then live. */
export async function applyRelease(language: string, release: Release, levels: string[], adminId: number | null = null): Promise<ReleaseResult> {
  const result: ReleaseResult = { opened: [], closed: [], live: null, problems: [] };
  const released = new Set((await db.levelRelease.findMany({ where: { language }, select: { level: true } })).map((row) => row.level));

  for (const level of release.open) {
    if (released.has(level)) continue;
    const blocking = (await levelChecklist(language, level)).filter((line) => line.kind === "block" && !line.ok);
    if (blocking.length > 0) {
      const why = blocking.map((line) => [line.text, ...line.details.map((detail) => `  ${detail}`)].join("\n")).join("\n");
      result.problems.push(`${level} did not open: its release checklist has ${blocking.length} blocking line(s)\n${why}`);
      break; // the levels above wait for this one
    }
    await db.$transaction(async (tx) => {
      await tx.levelRelease.create({ data: { language, level, released_by: adminId } });
      await logChange(tx, adminId, {
        action: "release",
        entity: "level_release",
        entityId: `${language}:${level}`,
        before: { released: false },
        after: { released: true },
      });
    });
    released.add(level);
    result.opened.push(level);
  }

  const wanted = new Set(release.open);
  for (const level of [...levels].reverse()) {
    if (!released.has(level) || wanted.has(level)) continue;
    await db.$transaction(async (tx) => {
      await tx.levelRelease.deleteMany({ where: { language, level } });
      await logChange(tx, adminId, {
        action: "release",
        entity: "level_release",
        entityId: `${language}:${level}`,
        before: { released: true },
        after: { released: false },
      });
    });
    released.delete(level);
    result.closed.push(level);
  }

  const live = release.live && released.has(levels[0]);
  if (release.live && !live) result.problems.push(`${language} is not shown in the app: its first level (${levels[0]}) is not open`);
  const now = (await db.language.findUnique({ where: { code: language }, select: { live: true } }))?.live ?? false;
  if (now !== live) {
    await db.$transaction(async (tx) => {
      await tx.language.upsert({ where: { code: language }, create: { code: language, live }, update: { live } });
      await logChange(tx, adminId, { action: "live", entity: "language", entityId: language, before: { live: now }, after: { live } });
    });
    result.live = { from: now, to: live };
  }
  // Each change went through `logChange`, which tells the learner content kept in memory to read itself again.
  return result;
}
