"use client";

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Gloss } from "@/engine/ex";
import { glossMatches, type Glossary } from "@/engine/gloss";
import { t } from "@/i18n";
import { splitLatin } from "@/lib/bidi";

/**
 * The meaning label of a touched word (PRD §5.9): its meaning in that place and, when it is written in another
 * form, its dictionary form under it (suis: être). One label at a time on a screen: opening one closes the others.
 */

/** The word's box (from the host's corner) and the host the label is drawn in. */
type Open = { key: string; meaning: string; lemma: string | null; lang: string | undefined; x: number; top: number; bottom: number; host: HTMLElement };

/** Room kept between the label and the screen's edge, and between the label and its word. */
const EDGE = 8;
const GAP = 10;

const CLOSE = "polyra:gloss";
/** Long enough to read a meaning and the word's form under it. */
const SHOWN_MS = 3200;

export function useGlossBubble() {
  const id = useId();
  const [open, setOpen] = useState<Open | null>(null);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const other = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) setOpen(null);
    };
    window.addEventListener(CLOSE, other);
    return () => window.removeEventListener(CLOSE, other);
  }, [id]);
  useEffect(() => {
    if (!open) return;
    const hide = () => setOpen(null);
    const timer = window.setTimeout(hide, SHOWN_MS);
    // Any scroll moves the word away from its label, the page's or a scrolling frame's.
    document.addEventListener("scroll", hide, { passive: true, capture: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("scroll", hide, { capture: true });
    };
  }, [open]);

  const show = (key: string, meaning: string, lemma: string | null | undefined, lang: string | undefined, el: HTMLElement) => {
    const box = el.getBoundingClientRect();
    // The label is drawn at the root of the app (or of the panel's phone frame, `data-phone`, which holds fixed elements),
    // so no moving card or bubble around the word can cover it or move it (owner, 6 Dec 2026).
    const host = (el.closest("[data-phone]") ?? el.closest(".lx") ?? document.body) as HTMLElement;
    const frame = host.matches("[data-phone]") ? host.getBoundingClientRect() : null;
    const left = frame?.left ?? 0;
    const top = frame?.top ?? 0;
    setOpen(open?.key === key ? null : { key, meaning, lemma: lemma ?? null, lang, x: box.left + box.width / 2 - left, top: box.top - top, bottom: box.bottom - top, host });
    window.dispatchEvent(new CustomEvent(CLOSE, { detail: id }));
  };

  // Kept inside the screen: moved sideways from the screen's edge, and under the word when there is no room above it.
  useLayoutEffect(() => {
    const node = label.current;
    if (!open || !node) return;
    const width = open.host.matches("[data-phone]") ? open.host.clientWidth : document.documentElement.clientWidth;
    const { offsetWidth: w, offsetHeight: h } = node;
    const x = Math.min(Math.max(open.x - w / 2, EDGE), Math.max(EDGE, width - EDGE - w));
    const y = open.top - GAP - h >= EDGE ? open.top - GAP - h : open.bottom + GAP;
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    node.style.visibility = "visible";
  }, [open]);

  const bubble = open ? (
    <span ref={label} className="gloss" role="status" style={{ visibility: "hidden" }}>
      <span>{open.meaning}</span>
      {open.lemma ? (
        <span className="gloss-lemma lat" lang={open.lang} dir="ltr">
          {open.lemma}
        </span>
      ) : null}
    </span>
  ) : null;
  return { openKey: open?.key ?? null, show, bubble: open && bubble ? createPortal(bubble, open.host) : null };
}

type Show = ReturnType<typeof useGlossBubble>["show"];

/** A touchable word: a tap or Enter shows its label. */
export function GlossWord({
  id,
  openKey,
  meaning,
  lemma,
  lang,
  show,
  onTap,
  className,
  children,
}: {
  id: string;
  openKey: string | null;
  meaning: string;
  lemma?: string | null;
  lang?: string;
  show: Show;
  onTap?: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={className ? `gl ${className}` : "gl"}
      role="button"
      tabIndex={0}
      aria-expanded={openKey === id}
      onClick={(event) => {
        show(id, meaning, lemma, lang, event.currentTarget);
        onTap?.();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        show(id, meaning, lemma, lang, event.currentTarget);
      }}
    >
      {children}
    </span>
  );
}

/** A Latin text with the words a glossary knows touchable (the same matches the server built it from). */
function glossRun(text: string, offset: number, glossary: Glossary, lang: string | undefined, bubble: ReturnType<typeof useGlossBubble>, onTap?: (gloss: Gloss) => void): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0;
  for (const { start, end, key } of glossMatches(text, (candidate) => candidate in glossary)) {
    const entry = glossary[key];
    const meaning = entry.name ? t("learn.session.properName") : entry.meaning;
    if (!meaning) continue;
    if (start > at) out.push(text.slice(at, start));
    const id = `${offset + start}`;
    out.push(
      <GlossWord
        key={id}
        id={id}
        openKey={bubble.openKey}
        meaning={meaning}
        lemma={entry.lemma}
        lang={lang}
        show={bubble.show}
        onTap={entry.wordId !== null && onTap ? () => onTap({ start, end, kind: "word", wordId: entry.wordId, meaning }) : undefined}
      >
        {text.slice(start, end)}
      </GlossWord>,
    );
    at = end;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/**
 * Persian text with French or German words in it (a lesson, a rule, a note), each Latin run isolated and set in the
 * target typeface like `Mixed`, its words touchable when the glossary knows them (owner, 5 Dec 2026: every word,
 * every place). `latin` is for a text that is all target language (a table's form).
 */
export function GlossText({ text, glossary, lang, latin = false, onTap }: { text: string; glossary?: Glossary | null; lang?: string; latin?: boolean; onTap?: (gloss: Gloss) => void }) {
  const bubble = useGlossBubble();
  const known = glossary && Object.keys(glossary).length > 0 ? glossary : null;
  if (latin) {
    return (
      <>
        {known ? glossRun(text, 0, known, lang, bubble, onTap) : text}
        {bubble.bubble}
      </>
    );
  }
  const pieces = splitLatin(text);
  // Where each piece starts, so every touchable word of the text has its own key.
  const starts = pieces.map((_, index) => pieces.slice(0, index).reduce((sum, part) => sum + part.text.length, 0));
  const parts = pieces.map((part, index) => {
    const from = starts[index];
    return part.latin ? (
      <bdi key={index} className="lat" lang={lang} dir="ltr">
        {known ? glossRun(part.text, from, known, lang, bubble, onTap) : part.text}
      </bdi>
    ) : (
      <Fragment key={index}>{part.text}</Fragment>
    );
  });
  return (
    <>
      {parts}
      {bubble.bubble}
    </>
  );
}
