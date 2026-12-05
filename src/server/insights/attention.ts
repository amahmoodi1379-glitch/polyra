import { db } from "@/server/db";
import { machineProgress } from "@/server/content/audio/machine";
import { sceneImages } from "@/server/content/images";
import type { LanguageCode } from "@/server/content/languages";
import { pendingReportCount } from "@/server/reports/copy";

/**
 * What waits for the owner in one language, for «خانه» (owner, 3 Dec 2026: content lives in the code and the panel
 * only watches). Each line is cheap to count; the details are on the page each line opens.
 */
export type Attention = {
  language: LanguageCode;
  /** Learners' reports not copied for Claude Code yet. */
  reports: number;
  /** Words already published: the content packs have come in. */
  published: number;
  /** The machine voice: off or unable to speak means learners hear the phone's voice, or nothing. */
  voice: { phase: "working" | "idle" | "unavailable" | "off"; waiting: number; made: number; failed: number };
  /** Scenes of the A1 path without their picture yet (PRD §8ج.7, «تصویرها»). */
  images: number;
};

const sum = (counts: Record<string, number>) => Object.values(counts).reduce((total, n) => total + n, 0);

export async function attention(language: LanguageCode): Promise<Attention> {
  const [reports, published, voice, scenes] = await Promise.all([
    pendingReportCount(language),
    db.word.count({ where: { language, status: "published" } }),
    machineProgress(language),
    sceneImages(language),
  ]);
  const images = scenes.filter((scene) => !scene.image).length;
  return { language, reports, published, voice: { phase: voice.phase, waiting: sum(voice.waiting), made: sum(voice.made), failed: voice.failed }, images };
}
