"use client";

import { useEffect, useRef } from "react";
import { GlossText, useGlossBubble } from "@/components/learn/gloss";
import { pop, reducedMotion, springIn, squish } from "@/components/learn/motion";
import { say } from "@/components/learn/speak";
import type { Ex, SentenceView } from "@/engine/ex";
import type { Graded } from "@/engine/grade";
import type { Card, SessionPlan } from "@/engine/session";
import { isItemKey, parseItemKey } from "@/engine/state";
import { t, tRich } from "@/i18n";
import { MiniPlay, WordText } from "./cards";
import { rightAnswer } from "./exercise";
import { glossPieces } from "./sentence";

/**
 * The sheet after every answer (PRD §3.5): the verdict, the right answer, why it was nearly right,
 * and after a mistake the word with its example or the unit's one-line rule. The sentence or word
 * plays by itself unless sound is off.
 */

const tones = { correct: "ok", near: "ok", wrong: "bad", idk: "idk" } as const;

const marks = {
  ok: <path d="M5 12.5l4.5 4.5L19 7" />,
  bad: <path d="M17 7L7 17M7 7l10 10" />,
  idk: <path d="M12 7.5v6M12 16.8v.2" />,
};

/** The word's example under a mistake, its words touchable for their meaning (PRD §5.9). */
function FbExample({ sentence, language }: { sentence: SentenceView; language: string }) {
  const bubble = useGlossBubble();
  return (
    <p className="fb-ex">
      <span className="lat" lang={language} dir="ltr">
        {glossPieces(sentence.text, 0, sentence.glosses, bubble, language)}
      </span>
      {sentence.translation ? <span>{sentence.translation}</span> : null}
      {bubble.bubble}
    </p>
  );
}

/**
 * Scrolls the card's answers (its last part) above the sheet when the sheet covers them: the options with the
 * right one marked, the tiles laid, the typed answer. The question at the top may move up under the bar.
 */
function keepAbove(card: HTMLElement, root: HTMLElement) {
  const body = root.querySelector<HTMLElement>(".screen-body.answered");
  const parts = body ? [...body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && !el.classList.contains("ex-grow") && el.offsetHeight > 0) : [];
  const last = parts[parts.length - 1];
  if (!last) return;
  // From the sheet's resting place, not where its spring is now.
  const top = (card.parentElement ?? card).getBoundingClientRect().bottom - card.offsetHeight;
  const over = last.getBoundingClientRect().bottom + 12 - top;
  if (over <= 0) return;
  const frame = root.querySelector<HTMLElement>(".phone-scroll");
  (frame ?? window).scrollBy({ top: over, behavior: reducedMotion() ? "auto" : "smooth" });
}

export function Feedback({
  verdict,
  ex,
  card,
  plan,
  language,
  muted,
  pretest = false,
  onContinue,
  onReport,
}: {
  verdict: Graded;
  ex: Ex;
  card: Pick<Card, "id"> & Partial<Pick<Card, "path">>;
  /** Where the exercise's word or lesson is looked up: the session plan, or «بازبینی» in the panel. */
  plan: Pick<SessionPlan, "words" | "lessons">;
  language: string;
  muted: boolean;
  /** A «پیش‌آزمون» (PRD §11.5): right shows the word card, wrong costs nothing and the intro card comes. */
  pretest?: boolean;
  onContinue: () => void;
  /** «گزارش اشکال» (PRD §13.10); absent in the panel's preview. */
  onReport?: () => void;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  // A «پیش‌آزمون» missed is no mistake: the intro card comes next (PRD §11.5).
  const tone = pretest && verdict.result === "wrong" ? "idk" : tones[verdict.result];

  // The sheet covers the bottom of the screen: the page makes room under the card for it (`--fb-h`, learner.css).
  useEffect(() => {
    const card = sheet.current;
    const root = card?.closest<HTMLElement>(".lx");
    if (!card || !root) return;
    const measure = () => root.style.setProperty("--fb-h", `${card.offsetHeight}px`);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(card);
    // Once the answers have moved up (`.answered .ex-grow`, half a second), what was answered stays above the sheet.
    const timer = window.setTimeout(() => keepAbove(card, root), 520);
    return () => {
      observer?.disconnect();
      window.clearTimeout(timer);
      root.style.removeProperty("--fb-h");
    };
  }, []);

  useEffect(() => {
    springIn(sheet.current);
    pop(mark.current);
    next.current?.focus({ preventScroll: true });
    if (!ex.after || muted) return;
    const timer = window.setTimeout(() => say(`fb:${card.id}`, ex.after!), 420);
    return () => window.clearTimeout(timer);
    // One sheet per answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const answer = verdict.result === "correct" || pretest ? null : rightAnswer(ex);
  // The exercise names its word or unit, also when the card serves a grammar sentence from the notebook.
  const item = isItemKey(ex.item) ? parseItemKey(ex.item) : null;
  const word = item?.type === "word" ? plan.words[item.id] : undefined;
  const lesson = item?.type === "grammar_unit" ? plan.lessons[item.id] : undefined;
  const missed = verdict.result === "wrong" || verdict.result === "idk";
  // A phonics question (PRD §8.2) does not come again in this session, and names the word it was about.
  const phonics = ex.item.startsWith("p:");
  const sentence = ex.q.sentence;
  const why =
    verdict.result === "near" && verdict.reason
      ? verdict.reason === "gender"
        ? tRich("learn.fb.why.gender", { article: <span className="lat">{ex.a.kind === "type" && ex.a.gender ? ex.a.gender.correct : (word?.word.article ?? "")}</span> })
        : verdict.reason === "case" && language === "de" && word?.word.pos === "noun"
          ? t("learn.fb.germanCase")
          : t(`learn.fb.why.${verdict.reason}`)
      : verdict.result === "wrong" && verdict.chosenWordId !== null && ex.a.kind === "type"
        ? // What was typed is another word of the list (zahlen for zählen): say so, it is a different meaning, not a slip.
          tRich("learn.fb.otherWord", { text: <span className="lat">{verdict.raw.split(" · ")[0]}</span> })
        : null;

  return (
    <div className="fb" data-tone={tone}>
      <div className="fb-card" ref={sheet} role="status" aria-live="polite">
        <div className="fb-head">
          <div className="fb-title">
            <span className="fb-mark" ref={mark} aria-hidden="true">
              <svg viewBox="0 0 24 24">{marks[tone]}</svg>
            </span>
            {pretest ? t(verdict.result === "correct" || verdict.result === "near" ? "learn.fb.pretestOk" : "learn.fb.pretestMissed") : t(`learn.fb.${verdict.result}`)}
          </div>
          {ex.after ? <MiniPlay id={`fb:${card.id}`} speak={ex.after} label={t("learn.session.playAgain")} /> : null}
        </div>
        {answer ? (
          <p className="fb-answer">
            {verdict.result === "idk" && !phonics ? t("learn.fb.idkAnswer") : t("learn.fb.answer")}{" "}
            {answer.fa ? (
              <span className="fa">{answer.text}</span>
            ) : (
              <span className="lat" lang={language} dir="ltr">
                {answer.text}
              </span>
            )}
          </p>
        ) : null}
        {why ? <p className="fb-why">{why}</p> : null}
        {missed && phonics && ex.q.heard?.meaning ? (
          <div className="fb-word">
            <span className="lat" lang={language} dir="ltr">
              {ex.q.heard.text}
            </span>
            <span>{ex.q.heard.meaning}</span>
          </div>
        ) : null}
        {(missed && !pretest) || (pretest && !missed && word) ? (
          word ? (
            <div className="fb-word">
              <WordText word={word.word} />
              <span>{word.word.meaning}</span>
            </div>
          ) : null
        ) : null}
        {pretest && !missed && word?.example ? <FbExample sentence={word.example} language={language} /> : null}
        {pretest && !missed ? <p className="fb-why">{t("learn.fb.pretestOkNote")}</p> : null}
        {missed && !pretest && word?.example && word.example.id !== sentence?.id ? <FbExample sentence={word.example} language={language} /> : null}
        {missed && lesson ? (
          <p className="fb-why">
            <b>{t("learn.session.rule")}: </b>
            <GlossText text={lesson.ruleLine} glossary={lesson.glossary} lang={language} />
          </p>
        ) : null}
        {sentence?.translation && verdict.result !== "correct" && sentence.translation !== answer?.text ? <p className="fb-tr">{sentence.translation}</p> : null}
        {missed && ex.item.startsWith("a:") && !card.path?.retry ? <p className="fb-why">{t("learn.path.again")}</p> : null}
        <button ref={next} type="button" className="primary jelly-press" onPointerDown={(event) => squish(event.currentTarget)} onClick={onContinue}>
          {t("learn.session.continue")}
        </button>
        {onReport ? (
          <button type="button" className="fb-report" onClick={onReport} data-report>
            {t("learn.report.open")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
