"use client";

import Link from "next/link";
import { useState, useTransition, type KeyboardEvent } from "react";
import { OctoArt } from "@/components/brand/octo";
import { Icon } from "@/components/learn/icons";
import { squish } from "@/components/learn/motion";
import { buzz, sfx } from "@/components/learn/sfx";
import { formatNumber, t } from "@/i18n";
import { beginFromZero, beginPlacementTest } from "../../actions";

type Props = {
  language: string;
  languageName: string;
  askLength: boolean;
  lengths: number[];
  initialLength: number;
  estimates: Record<string, string>;
  canGoBack: boolean;
};

export function StartFlow({ language, languageName, askLength, lengths, initialLength, estimates, canGoBack }: Props) {
  const [step, setStep] = useState<"length" | "begin">(askLength ? "length" : "begin");
  const [minutes, setMinutes] = useState(lengths.includes(initialLength) ? initialLength : 15);
  const [pending, startTransition] = useTransition();
  const estimate = estimates[String(minutes)]?.trim();

  function pick(value: number) {
    if (value !== minutes) sfx("toggle", 0.4);
    setMinutes(value);
  }

  // A radio group moves with the arrow keys (WAI-ARIA): down and the reading direction's "forward" arrow
  // go to the next length, up and the other arrow to the previous one.
  function moveChoice(event: KeyboardEvent<HTMLDivElement>) {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const delta =
      event.key === "ArrowDown" || event.key === (rtl ? "ArrowLeft" : "ArrowRight")
        ? 1
        : event.key === "ArrowUp" || event.key === (rtl ? "ArrowRight" : "ArrowLeft")
          ? -1
          : 0;
    if (!delta) return;
    event.preventDefault();
    const at = Math.max(0, lengths.indexOf(minutes));
    const next = (at + delta + lengths.length) % lengths.length;
    pick(lengths[next]);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]")[next]?.focus();
  }

  const back =
    step === "begin" && askLength ? (
      <button type="button" className="icon-btn" aria-label={t("learn.start.back")} onClick={() => setStep("length")}>
        <Icon name="l-fwd" className="i fwd" />
      </button>
    ) : canGoBack ? (
      <Link className="icon-btn" href="/start" aria-label={t("learn.start.back")}>
        <Icon name="l-fwd" className="i fwd" />
      </Link>
    ) : null;

  return (
    <main className="app">
      <div className="screen fill">
        <div className="sbar">{back ?? <span style={{ height: 44 }} />}</div>
        {step === "length" ? (
          <>
            <header className="intro-head" style={{ paddingTop: "4vh" }}>
              <h1 id="length-title">{t("learn.start.lengthTitle")}</h1>
              <p className="promise">{t("learn.start.lengthHint")}</p>
            </header>
            <div className="minutes" role="radiogroup" aria-labelledby="length-title" onKeyDown={moveChoice}>
              {lengths.map((value, index) => {
                const on = value === minutes;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={t("learn.start.minutes", { n: value })}
                    tabIndex={on || (!lengths.includes(minutes) && index === 0) ? 0 : -1}
                    className="minute jelly-press"
                    onPointerDown={(event) => squish(event.currentTarget)}
                    onClick={() => pick(value)}
                  >
                    <span className="n">{formatNumber(value)}</span>
                    <span className="u">{t("learn.start.minuteUnit")}</span>
                    <span className="tick">
                      <Icon name="l-check" className="i s" />
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="promise num minutes-note" aria-live="polite">
              {estimate}
            </p>
            <div className="cta">
              <button
                type="button"
                className="primary jelly-press"
                onPointerDown={(event) => squish(event.currentTarget)}
                onClick={() => {
                  sfx("release", 0.45);
                  setStep("begin");
                }}
              >
                {t("learn.start.next")}
              </button>
            </div>
          </>
        ) : (
          <>
            <header className="intro-head with-art">
              <OctoArt kind="headphones" alt={t("learn.start.art")} className="intro-art" />
              <h1>{t("learn.start.beginTitle", { language: languageName })}</h1>
              <p className="promise">{t("learn.start.promise")}</p>
            </header>
            <div className="choices">
              <button
                type="button"
                className="choice jelly-press"
                disabled={pending}
                onPointerDown={(event) => squish(event.currentTarget)}
                onClick={() => {
                  sfx("arrival", 0.5);
                  buzz(10);
                  startTransition(() => beginFromZero(language, askLength ? minutes : null));
                }}
              >
                <span>
                  {t("learn.start.fromZero")}
                  <small>{t("learn.start.fromZeroHint")}</small>
                </span>
                <Icon name="l-back" className="i s fwd" />
              </button>
              <button
                type="button"
                className="choice jelly-press"
                disabled={pending}
                onPointerDown={(event) => squish(event.currentTarget)}
                onClick={() => {
                  sfx("arrival", 0.5);
                  buzz(10);
                  startTransition(() => beginPlacementTest(language, askLength ? minutes : null));
                }}
              >
                <span>
                  {t("learn.start.placement")}
                  <small>{t("learn.start.placementHint")}</small>
                </span>
                <Icon name="l-back" className="i s fwd" />
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
