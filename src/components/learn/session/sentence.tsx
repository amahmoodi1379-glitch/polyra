"use client";

import type { ReactNode } from "react";
import { GlossWord, useGlossBubble } from "@/components/learn/gloss";
import type { Gloss, SentenceView } from "@/engine/ex";
import { formatNumber, t } from "@/i18n";
import { cn } from "@/lib/utils";

/**
 * A sentence of the target language with its blanks (PRD §5.6) and touchable words (PRD §5.9): a tap
 * on a word shows its meaning above it, a name says «اسم خاص», a number is read in Persian.
 */

export type Fill = { text: string; state: "pick" | "ok" | "bad" } | null;

function glossText(gloss: Gloss, surface: string): string | null {
  if (gloss.kind === "name") return t("learn.session.properName");
  if (gloss.kind === "number") return gloss.meaning ?? (/^\d+$/.test(surface) ? formatNumber(Number(surface)) : null);
  return gloss.meaning;
}

type Bubble = ReturnType<typeof useGlossBubble>;

/**
 * One text piece cut at its touchable words; `from` is where it starts in the whole sentence. `marked` words
 * (the word a card is about) are set in italics.
 */
export function glossPieces(text: string, from: number, glosses: Gloss[], bubble: Bubble, lang: string, onTap?: (gloss: Gloss) => void, marked?: (gloss: Gloss) => boolean) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const gloss of glosses) {
    const start = gloss.start - from;
    const end = gloss.end - from;
    if (end <= 0 || start >= text.length || start < at) continue;
    const surface = text.slice(start, end);
    const meaning = glossText(gloss, surface);
    if (!meaning) continue;
    if (start > at) out.push(text.slice(at, start));
    const key = `${gloss.start}`;
    const word = (
      <GlossWord key={key} id={key} openKey={bubble.openKey} meaning={meaning} lemma={gloss.lemma} lang={lang} show={bubble.show} onTap={onTap ? () => onTap(gloss) : undefined}>
        {surface}
      </GlossWord>
    );
    out.push(marked?.(gloss) ? <em key={key}>{word}</em> : word);
    at = end;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

export function SentenceLine({
  view,
  fills = [],
  small,
  language,
  touch = true,
  onTap,
  onBlank,
}: {
  view: SentenceView;
  fills?: Fill[];
  small?: boolean;
  language: string;
  touch?: boolean;
  onTap?: (gloss: Gloss) => void;
  onBlank?: (index: number) => void;
}) {
  const bubble = useGlossBubble();

  // Where each segment starts in the sentence text, a blank counted by its size.
  const sizes = view.segments.map((segment) => (segment.t === "text" ? segment.s.length : segment.size));
  const starts = sizes.map((_, index) => sizes.slice(0, index).reduce((sum, size) => sum + size, 0));
  const glosses = touch ? view.glosses : [];
  return (
    <>
      <p className={cn("ex-sentence lat", small && "sm")} lang={language} dir="ltr">
        {view.segments.map((segment, index) => {
          if (segment.t === "text") return <span key={index}>{glossPieces(segment.s, starts[index], glosses, bubble, language, onTap)}</span>;
          const fill = fills[segment.i] ?? null;
          const label = view.segments.filter((item) => item.t === "blank").length > 1 ? t("learn.session.blankN", { n: segment.i + 1 }) : t("learn.session.blank");
          const body = fill ? fill.text : segment.first ? <span className="first">{segment.first}</span> : null;
          const className = cn("slot", fill && "filled", fill?.state);
          return onBlank ? (
            <button key={index} type="button" className={className} aria-label={label} onClick={() => onBlank(segment.i)}>
              {body}
            </button>
          ) : (
            <span key={index} className={className} aria-label={fill ? undefined : label}>
              {body}
            </span>
          );
        })}
      </p>
      {bubble.bubble}
    </>
  );
}
