"use client";

import { squish } from "@/components/learn/motion";
import { sfx } from "@/components/learn/sfx";
import { WritingEditor } from "@/components/learn/writing";
import type { WritingTaskC } from "@/engine/production";
import { t } from "@/i18n";

/**
 * This week's guided writing as the last step of a mixed session (PRD §8b.6, changed by DECISIONS.md
 * 30 Nov 2026): the learner no longer has to remember it. First a short ask, then the same editor as the
 * writing page; «این بار نه» goes to the end screen and the task waits for the next session.
 */
export function WritingStep({
  language,
  task,
  minToFinish,
  writing,
  onWrite,
  onDone,
}: {
  language: string;
  task: WritingTaskC;
  minToFinish: number;
  writing: boolean;
  onWrite: () => void;
  onDone: () => void;
}) {
  if (writing) return <WritingEditor language={language} task={task} minToFinish={minToFinish} trying={false} onDone={onDone} />;
  return (
    <>
      <div className="screen-body write-step">
        <p className="prod-kicker">{t("learn.writing.stepKicker")}</p>
        <h1 className="prompt">{t("learn.writing.stepTitle")}</h1>
        <p className="write-prompt">{task.promptFa}</p>
        <p className="prompt-sub num">{t("learn.writing.stepBody", { min: task.minWords, max: task.maxWords })}</p>
      </div>
      <div className="cta">
        <button
          type="button"
          className="primary jelly-press"
          onPointerDown={(event) => squish(event.currentTarget)}
          onClick={() => {
            sfx("release", 0.45);
            onWrite();
          }}
        >
          {t("learn.writing.stepGo")}
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            sfx("droplet", 0.4);
            onDone();
          }}
        >
          {t("learn.writing.stepLater")}
        </button>
      </div>
    </>
  );
}
