import { writingMinToFinish, type WritingTaskC } from "@/engine/production";
import type { LanguageCode } from "@/server/content/languages";
import { previewSession, type Learner } from "./session";
import { writingPage } from "./writing";

/**
 * What comes after a finished session (DECISIONS.md 30 Nov 2026), worked out once its answers are written:
 * whether anything of today's plan is left, so the end can say «برنامه امروز تمام شد» and lead with «تا فردا»,
 * and this week's writing, the last step of a mixed session while it waits (PRD §8b.6 as changed).
 */
export type AfterSession = {
  dayDone: boolean;
  /** «تمرین بیشتر روی کلمه‌های امروز» (PRD §10.8), the second button once the day is done. */
  extra: boolean;
  writing: { task: WritingTaskC; minToFinish: number } | null;
};

export async function afterSession(user: Learner, language: LanguageCode, scope: string, at: Date): Promise<AfterSession> {
  const [preview, page] = await Promise.all([previewSession(user, language, at), scope === "mixed" ? writingPage(user, language, null, at) : null]);
  return {
    dayDone: !!preview?.empty,
    extra: !!preview?.extra,
    writing: page && !page.locked && !page.trying ? { task: page.task, minToFinish: writingMinToFinish(page.task) } : null,
  };
}
