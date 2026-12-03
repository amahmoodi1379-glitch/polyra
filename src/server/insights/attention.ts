import { db } from "@/server/db";
import { machineProgress } from "@/server/content/audio/machine";
import type { LanguageCode } from "@/server/content/languages";
import { typeCounts } from "@/server/content/library/list";
import { librarySlugs } from "@/server/content/library/slugs";
import { openCounts } from "@/server/content/resolve";
import { openReportCount } from "@/server/reports/list";
import { appSetting } from "@/server/settings/read";

/**
 * What waits for the owner in one language, for «خانه» (owner, 3 Dec 2026: the panel only edits and
 * watches). Each line is cheap to count; the details are on the page each line opens.
 */
export type Attention = {
  language: LanguageCode;
  reports: { open: number; high: number };
  /** Words already published: content is in, even before a level is open. */
  published: number;
  live: boolean;
  /** Levels whose content is published but which learners cannot reach yet, lowest first. */
  closedLevels: string[];
  /** Approved and ready to publish, or waiting on «بازبینی» or «موارد منتظر تصمیم». */
  approved: number;
  reviewing: number;
  open: { candidates: number; suspects: number; duplicates: number };
  /** The machine voice: off or unable to speak means learners hear the phone's voice, or nothing. */
  voice: { phase: "working" | "idle" | "unavailable" | "off"; waiting: number; failed: number };
};

const total = (counts: Record<string, number>) => librarySlugs.reduce((sum, slug) => sum + (counts[slug] ?? 0), 0);

export async function attention(language: LanguageCode): Promise<Attention> {
  const [reports, levels, releases, row, byLevel, approved, reviewing, open, voice] = await Promise.all([
    openReportCount(language),
    appSetting<string[]>(`levels.${language}`),
    db.levelRelease.findMany({ where: { language }, select: { level: true } }),
    db.language.findUnique({ where: { code: language }, select: { live: true } }),
    db.word.groupBy({ by: ["level"], where: { language, status: "published" }, _count: { _all: true } }),
    typeCounts(language, "approved"),
    typeCounts(language, "needs_review"),
    openCounts(language),
    machineProgress(language),
  ]);
  const released = new Set(releases.map((release) => release.level));
  const publishedIn = new Map(byLevel.map((item) => [item.level, item._count._all]));
  const waiting = Object.values(voice.waiting).reduce((sum, n) => sum + n, 0);
  return {
    language,
    reports,
    published: [...publishedIn.values()].reduce((sum, n) => sum + n, 0),
    live: row?.live ?? false,
    closedLevels: levels.filter((level) => !released.has(level) && (publishedIn.get(level) ?? 0) > 0),
    approved: total(approved),
    reviewing: total(reviewing),
    open,
    voice: { phase: voice.phase, waiting, failed: voice.failed },
  };
}
