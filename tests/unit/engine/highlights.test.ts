/**
 * The home's plan line (DECISIONS.md 30 Nov 2026): what the start button would teach today, read from the
 * plan the start button builds.
 */
import { describe, expect, it } from "vitest";
import { buildSession } from "@/engine/session/build";
import { planHighlights } from "@/engine/session/highlights";
import type { LessonView, SessionPlan } from "@/engine/session/types";
import { tehranDate } from "@/engine/time";
import { syntheticContent } from "../../../fixtures/synthetic";
import { freshLearner, newDay } from "../../../fixtures/synthetic/learner";
import { settings } from "./kit";

const NOW = new Date("2026-03-21T08:00:00Z");
const TODAY = tehranDate(NOW);

function firstDayPlan(): SessionPlan {
  const built = buildSession(syntheticContent(), newDay(freshLearner("fr", { sessionLength: 10 }), TODAY), settings(), NOW, TODAY, {
    scope: "mixed",
    lengthMin: 10,
    noAudio: false,
    cap: null,
    seed: "highlights",
  });
  if (built.kind !== "plan") throw new Error(built.kind);
  return built.plan;
}

const lesson = (unitId: number, title: string): LessonView => ({ unitId, title, lesson: "", buildTable: null, examples: [], ruleLine: "", commonMistake: null, canDo: null });

describe("the plan line under the jelly", () => {
  it("names the first day's new words and nothing it does not hold", () => {
    const plan = firstDayPlan();
    const h = planHighlights(plan);
    expect(h.newWords).toBe(plan.summary.newWords);
    expect(h.newWords).toBeGreaterThan(0);
    expect(h).toMatchObject({ reviews: 0, newUnits: 0, lesson: null, resumeText: false, speaking: false });
  });

  it("gives the title of the first new lesson, and only of a new one", () => {
    const plan = firstDayPlan();
    const withLessons = (fresh: boolean): SessionPlan => ({
      ...plan,
      queue: [{ id: "x1", t: "lesson", item: "u:7", ...(fresh ? { fresh } : {}) }, { id: "x2", t: "lesson", item: "u:9", fresh: true }, ...plan.queue],
      lessons: { 7: lesson(7, "حرف تعریف"), 9: lesson(9, "صرف être") },
    });
    expect(planHighlights(withLessons(true)).lesson).toBe("حرف تعریف");
    expect(planHighlights(withLessons(false)).lesson).toBe("صرف être");
  });

  it("notices a phonics round and a speaking card", () => {
    const plan = firstDayPlan();
    expect(planHighlights({ ...plan, phonics: null }).phonics).toBe(false);
    expect(planHighlights({ ...plan, phonics: { lessonId: 1 } as SessionPlan["phonics"] }).phonics).toBe(true);
    expect(planHighlights({ ...plan, queue: [...plan.queue, { id: "s1", t: "speak", item: "s:4" }] }).speaking).toBe(true);
  });
});
