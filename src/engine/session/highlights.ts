import type { SessionPlan } from "./types";

/**
 * What the home's plan line names (DECISIONS.md 30 Nov 2026, «یک خط آدمی زیر ژله»): the session the start
 * button would build, told in things rather than one number, e.g. «۱۲ مرور، ۳ کلمه تازه و درس حرف تعریف».
 */
export type PlanHighlights = {
  reviews: number;
  newWords: number;
  newUnits: number;
  newConj: number;
  newTexts: number;
  resumeText: boolean;
  /** The title of the first new grammar lesson, when the session teaches one. */
  lesson: string | null;
  /** A phonics round (PRD §8.3). */
  phonics: boolean;
  /** A speaking card: «بگو، بعد بشنو», a dialogue or find the mistake (PRD §8b). */
  speaking: boolean;
  /** A1 path lessons (PRD §8ج.4): how many, and the first one's title. Absent in older previews. */
  pathLessons?: number;
  pathLesson?: string | null;
};

export function planHighlights(plan: SessionPlan): PlanHighlights {
  const lessonCard = plan.queue.find((card) => card.t === "lesson" && card.fresh);
  const unitId = lessonCard ? Number(lessonCard.item.slice(2)) : NaN;
  return {
    reviews: plan.summary.reviews,
    newWords: plan.summary.newWords,
    newUnits: plan.summary.newUnits,
    newConj: plan.summary.newConj,
    newTexts: plan.summary.newTexts,
    resumeText: plan.summary.resumeText,
    lesson: plan.lessons[unitId]?.title ?? null,
    phonics: !!plan.phonics,
    speaking: plan.queue.some((card) => card.t === "speak" || card.t === "dialogue" || card.t === "errorfix"),
    pathLessons: plan.summary.newLessons ?? 0,
    pathLesson: Object.values(plan.path ?? {}).sort((a, b) => a.unit.no - b.unit.no || a.no - b.no)[0]?.title ?? null,
  };
}
