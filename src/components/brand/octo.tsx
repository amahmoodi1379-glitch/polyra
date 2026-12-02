import { useId, type Ref } from "react";
import { cn } from "@/lib/utils";
import "./octo.css";

/**
 * The Polyra octopus (DECISIONS.md 30 Nov 2026): the pink octopus with round glasses from the owner's art.
 * It appears only at a few moments (start, building a session, the end, done for today, offline, errors,
 * «درباره»), never during an exercise and never in the teacher panel. It has no name and never speaks.
 *
 * `OctoFace` is drawn over a body: the WebGL jelly on the home, or `octo-body.webp` (the same shader,
 * rendered once at rest) everywhere else. Its viewBox is centred on the body's middle, and it is 60% of
 * the body's box wide.
 */

export type OctoMood = "open" | "sleep" | "wink" | "busy" | "puzzled";

/** Brand files are kept by the service worker; a new drawing gets a new `v` so phones fetch it again. */
const V = "?v=1";
export const BRAND = {
  body: `/brand/octo-body.webp${V}`,
  book: `/brand/octo-book.webp${V}`,
  headphones: `/brand/octo-headphones.webp${V}`,
} as const;

export function OctoFace({ mood = "open", className, ref }: { mood?: OctoMood; className?: string; ref?: Ref<SVGSVGElement> }) {
  const blush = `octo-ck-${useId()}`;
  return (
    <svg ref={ref} className={cn("octo-face", className)} viewBox="-90 -50 180 100" data-mood={mood} aria-hidden="true" focusable="false">
      {/* The cheeks: a soft blush under the outer edge of each lens, well inside the head (owner, 2 Dec 2026). */}
      <defs>
        <radialGradient id={blush} className="blush">
          <stop offset="0" stopOpacity="0.55" />
          <stop offset="0.55" stopOpacity="0.32" />
          <stop offset="1" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="ck" fill={`url(#${blush})`}>
        <ellipse cx="-49" cy="31" rx="13" ry="8" />
        <ellipse cx="49" cy="31" rx="13" ry="8" />
      </g>
      <g className="open">
        <g className="eye l">
          <g className="pupil">
            <circle className="iris" cx="-35" cy="1" r="22.5" />
            <path className="ring" d="M-52 8 A19 19 0 0 0 -18 8" />
            <circle className="hl" cx="-43" cy="-7.5" r="8" />
            <circle className="hl s" cx="-26.5" cy="9.5" r="3.4" />
          </g>
        </g>
        <g className="eye r">
          <g className="pupil">
            <circle className="iris" cx="35" cy="1" r="22.5" />
            <path className="ring" d="M18 8 A19 19 0 0 0 52 8" />
            <circle className="hl" cx="27" cy="-7.5" r="8" />
            <circle className="hl s" cx="43.5" cy="9.5" r="3.4" />
          </g>
        </g>
      </g>
      <g className="shut">
        <path d="M-48 3 Q-35 13 -22 3" />
        <path d="M22 3 Q35 13 48 3" />
      </g>
      <path className="wk" d="M22 6 Q35 -7 48 6" />
      <path className="mouth" d="M-10 37 Q0 45.5 10 37" />
      <path className="mouth-alt" d="M-11 40 q5.5 -5 11 0 t11 0" />
      <g className="glasses">
        <circle cx="-35" cy="0" r="30.5" />
        <circle cx="35" cy="0" r="30.5" />
        <path d="M-5 -4 Q0 -8 5 -4" />
        <path d="M-65 -3 L-82 -8" />
        <path d="M65 -3 L82 -8" />
      </g>
      <path className="glint" d="M-58 -10 A25 25 0 0 1 -45 -24" />
      <path className="glint" d="M12 -10 A25 25 0 0 1 25 -24" />
    </svg>
  );
}

/**
 * A small octopus for the calm full-screen moments: building the session, offline, an error. It blinks
 * now and then and, when `bob` is set, floats gently; both stop under reduced motion.
 */
export function OctoMini({ mood = "open", size = 132, bob = false, className }: { mood?: OctoMood; size?: number; bob?: boolean; className?: string }) {
  return (
    <span className={cn("octo-mini", bob && "bob", className)} style={{ "--octo-s": `${size}px` } as React.CSSProperties} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed brand file, sized by CSS */}
      <img src={BRAND.body} alt="" width={480} height={480} decoding="async" draggable={false} />
      <OctoFace mood={mood} />
    </span>
  );
}

/** One of the owner's octopus drawings, cut out for both themes. */
export function OctoArt({ kind, alt, className }: { kind: "book" | "headphones"; alt: string; className?: string }) {
  const size = kind === "book" ? { width: 480, height: 514 } : { width: 480, height: 470 };
  return (
    <span className={cn("octo-art", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed brand file, sized by CSS */}
      <img src={BRAND[kind]} alt={alt} {...size} decoding="async" draggable={false} />
    </span>
  );
}
