import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

/**
 * The learner app's icons (DESIGN.md, «Icons»; DECISIONS.md 30 Nov 2026): one round, soft duotone family
 * drawn for Polyra on a 24-unit grid, kin to the octopus. Each has a pale body in its own color (16%) under a
 * 1.7px round line, so it reads as blush and raspberry on a raspberry icon. `i-*` are the four skills, drawn a
 * little larger; `l-*` the rest. The sprite is rendered once by the learner layout; `Icon` points at a symbol.
 */

export type IconName =
  | "i-vocab"
  | "i-gram"
  | "i-listen"
  | "i-read"
  | "l-chain"
  | "l-snow"
  | "l-gear"
  | "l-chev"
  | "l-dots"
  | "l-x"
  | "l-mute"
  | "l-spk"
  | "l-spk1"
  | "l-tempo"
  | "l-mic"
  | "l-note"
  | "l-stack"
  | "l-type"
  | "l-back"
  | "l-fwd"
  | "l-flag"
  | "l-cal"
  | "l-check"
  | "l-search"
  | "l-book"
  | "l-text"
  | "l-offline"
  | "l-lock"
  | "l-logout"
  | "l-reset"
  | "l-panel"
  | "l-info"
  | "l-erase"
  | "l-shift"
  | "l-table"
  | "l-swap"
  | "l-stop"
  | "l-play"
  | "l-pause"
  | "l-clock"
  | "l-share"
  | "l-add"
  | "l-star"
  | "l-map";

export function Icon({ name, className, ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const duotone = name.startsWith("i-");
  return (
    <svg className={cn(duotone ? "ico" : "i", className)} aria-hidden="true" focusable="false" {...rest}>
      <use href={`#${name}`} />
    </svg>
  );
}

/** A pale body under the line. */
const F = { fill: "currentColor", fillOpacity: 0.16, stroke: "none" } as const;
/** A pale body with the line around it. */
const B = { fill: "currentColor", fillOpacity: 0.16 } as const;
/** A small solid part. */
const S = { fill: "currentColor", stroke: "none" } as const;

export function IconSprite() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        {/* ── the four skills ── */}
        <symbol id="i-vocab" viewBox="0 0 24 24">
          <rect {...F} x="4" y="6" width="12.5" height="14.5" rx="3" />
          <rect x="4" y="6" width="12.5" height="14.5" rx="3" />
          <path d="M8 3.5h8.5A3.5 3.5 0 0 1 20 7v9.5" />
          <path d="M7.6 16.5l2.65-6.6 2.65 6.6M8.6 14.2h3.3" />
        </symbol>
        <symbol id="i-gram" viewBox="0 0 24 24">
          <path {...B} d="M4.5 8.5h3.7a2.3 2.3 0 0 1 4.6 0h3.7v3.7a2.3 2.3 0 0 1 0 4.6v3.7h-12z" />
        </symbol>
        <symbol id="i-listen" viewBox="0 0 24 24">
          <path d="M4.5 15.5v-3.2a7.5 7.5 0 0 1 15 0v3.2" />
          <rect {...B} x="3.5" y="13.5" width="4.6" height="7" rx="2.1" />
          <rect {...B} x="15.9" y="13.5" width="4.6" height="7" rx="2.1" />
        </symbol>
        <symbol id="i-read" viewBox="0 0 24 24">
          <path {...B} d="M12 7c-1.9-1.5-4.6-2.2-8-1.9v12.6c3.4-.3 6.1.4 8 1.9 1.9-1.5 4.6-2.2 8-1.9V5.1c-3.4-.3-6.1.4-8 1.9z" />
          <path d="M12 7v12.6" />
        </symbol>

        {/* ── the rest ── */}
        <symbol id="l-chain" viewBox="0 0 24 24">
          <path d="M10.2 13.8l3.6-3.6" />
          <path d="M8.4 11.1l-2 2a3.3 3.3 0 0 0 4.7 4.7l2-2" />
          <path d="M15.6 12.9l2-2a3.3 3.3 0 0 0-4.7-4.7l-2 2" />
        </symbol>
        <symbol id="l-snow" viewBox="0 0 24 24">
          <circle {...F} cx="12" cy="12" r="8" />
          <path d="M12 4v16M5.1 8l13.8 8M5.1 16l13.8-8M10 5.6l2 1.6 2-1.6M10 18.4l2-1.6 2 1.6" />
        </symbol>
        <symbol id="l-gear" viewBox="0 0 24 24">
          <path d="M4 8h8.5M17.5 8H20M4 16h2.5M11.5 16H20" />
          <circle {...B} cx="15" cy="8" r="2.5" />
          <circle {...B} cx="9" cy="16" r="2.5" />
        </symbol>
        <symbol id="l-chev" viewBox="0 0 24 24">
          <path d="M7 10l5 5 5-5" />
        </symbol>
        <symbol id="l-dots" viewBox="0 0 24 24">
          <circle {...S} cx="6" cy="12" r="1.6" />
          <circle {...S} cx="12" cy="12" r="1.6" />
          <circle {...S} cx="18" cy="12" r="1.6" />
        </symbol>
        <symbol id="l-share" viewBox="0 0 24 24">
          <rect {...F} x="5" y="10.5" width="14" height="10" rx="3" />
          <path d="M12 3.5v11M8.2 7.2 12 3.5l3.8 3.7M8 10.5H7.5A2.5 2.5 0 0 0 5 13v5a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18v-5a2.5 2.5 0 0 0-2.5-2.5H16" />
        </symbol>
        <symbol id="l-add" viewBox="0 0 24 24">
          <rect {...B} x="4" y="4" width="16" height="16" rx="5" />
          <path d="M12 8.5v7M8.5 12h7" />
        </symbol>
        <symbol id="l-x" viewBox="0 0 24 24">
          <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
        </symbol>
        <symbol id="l-mute" viewBox="0 0 24 24">
          <path {...B} d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z" />
          <path d="M15.5 9.5l5 5M20.5 9.5l-5 5" />
        </symbol>
        <symbol id="l-spk" viewBox="0 0 24 24">
          <path {...B} d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z" />
          <path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4" />
        </symbol>
        <symbol id="l-spk1" viewBox="0 0 24 24">
          <path {...B} d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z" />
          <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
        </symbol>
        <symbol id="l-tempo" viewBox="0 0 24 24">
          <path {...F} d="M5 18.5a8.5 8.5 0 1 1 14 0z" />
          <path d="M5 18.5a8.5 8.5 0 1 1 14 0" />
          <path d="M12 14.5 8.4 11.2" />
          <circle {...S} cx="12" cy="14.5" r="1.5" />
        </symbol>
        <symbol id="l-mic" viewBox="0 0 24 24">
          <rect {...B} x="9" y="3" width="6" height="11" rx="3" />
          <path d="M18.5 11a6.5 6.5 0 0 1-13 0M12 17.5V21M9 21h6" />
        </symbol>
        <symbol id="l-stop" viewBox="0 0 24 24">
          <rect {...B} x="6.5" y="6.5" width="11" height="11" rx="3" />
        </symbol>
        <symbol id="l-play" viewBox="0 0 24 24">
          <path {...B} d="M8 5.8v12.4a1.2 1.2 0 0 0 1.8 1l10-6.2a1.2 1.2 0 0 0 0-2l-10-6.2a1.2 1.2 0 0 0-1.8 1z" />
        </symbol>
        <symbol id="l-pause" viewBox="0 0 24 24">
          <rect {...B} x="6.5" y="5" width="3.8" height="14" rx="1.6" />
          <rect {...B} x="13.7" y="5" width="3.8" height="14" rx="1.6" />
        </symbol>
        <symbol id="l-clock" viewBox="0 0 24 24">
          <circle {...B} cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 2M10 2.5h4" />
        </symbol>
        <symbol id="l-note" viewBox="0 0 24 24">
          <path {...B} d="M6 3.8h10.5a2 2 0 0 1 2 2v12.4a2 2 0 0 1-2 2H6z" />
          <path d="M9 3.8v16.4M12 8.5h3.5M12 12h3.5" />
        </symbol>
        <symbol id="l-stack" viewBox="0 0 24 24">
          <rect {...B} x="4" y="9" width="16" height="11" rx="2.6" />
          <path d="M6.2 6.2h11.6M8.4 3.6h7.2" />
        </symbol>
        <symbol id="l-book" viewBox="0 0 24 24">
          <path {...F} d="M7.5 3.8h10a1.5 1.5 0 0 1 1.5 1.5v10.2H7.5A2.5 2.5 0 0 0 5 18V6.3a2.5 2.5 0 0 1 2.5-2.5z" />
          <path d="M5 18V6.3a2.5 2.5 0 0 1 2.5-2.5h10A1.5 1.5 0 0 1 19 5.3v13.2a1.5 1.5 0 0 1-1.5 1.5h-10A2.5 2.5 0 0 1 5 18a2.5 2.5 0 0 1 2.5-2.5H19" />
          <path d="M9.5 7.8h5" />
        </symbol>
        <symbol id="l-text" viewBox="0 0 24 24">
          <path {...B} d="M7 3.5h6.8l4.7 4.7v11.3a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z" />
          <path d="M13.6 3.7v4.8h4.8M9 12.5h6M9 16h4" />
        </symbol>
        <symbol id="l-type" viewBox="0 0 24 24">
          <path {...B} d="M15.6 4.6a2.1 2.1 0 0 1 3 3L8.9 17.3 4.6 18.4l1.1-4.3z" />
          <path d="M13.8 6.4l3 3M12.5 20h7" />
        </symbol>
        <symbol id="l-back" viewBox="0 0 24 24">
          <path d="M14.5 6.5 9 12l5.5 5.5" />
        </symbol>
        <symbol id="l-fwd" viewBox="0 0 24 24">
          <path d="M9.5 6.5 15 12l-5.5 5.5" />
        </symbol>
        <symbol id="l-flag" viewBox="0 0 24 24">
          <path {...B} d="M5.5 4.5h10.5l-2 4 2 4H5.5" />
          <path d="M5.5 20.5v-16" />
        </symbol>
        <symbol id="l-cal" viewBox="0 0 24 24">
          <rect {...B} x="3.5" y="5" width="17" height="15" rx="3.2" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        </symbol>
        <symbol id="l-star" viewBox="0 0 24 24">
          <path
            {...B}
            d="M12 3.6c.4 0 .8.2 1 .6l2.1 4.3 4.7.7c.9.1 1.3 1.2.6 1.9l-3.4 3.3.8 4.7c.2.9-.8 1.6-1.6 1.2L12 18.1l-4.2 2.2c-.8.4-1.8-.3-1.6-1.2l.8-4.7-3.4-3.3c-.7-.7-.3-1.8.6-1.9l4.7-.7 2.1-4.3c.2-.4.6-.6 1-.6z"
          />
        </symbol>
        <symbol id="l-map" viewBox="0 0 24 24">
          <circle {...B} cx="6.5" cy="17.5" r="2.5" />
          <circle {...B} cx="17.5" cy="6.5" r="2.5" />
          <path d="M9 17.5h6.5a2.75 2.75 0 0 0 0-5.5h-7a2.75 2.75 0 0 1 0-5.5H15" />
        </symbol>
        <symbol id="l-check" viewBox="0 0 24 24">
          <path d="M5.5 12.5l4.2 4.2L18.5 7.8" />
        </symbol>
        <symbol id="l-search" viewBox="0 0 24 24">
          <circle {...B} cx="11" cy="11" r="6.5" />
          <path d="m20 20-4.2-4.2" />
        </symbol>
        <symbol id="l-offline" viewBox="0 0 24 24">
          <path d="M2.5 9a15 15 0 0 1 4-2.6M21.5 9A15 15 0 0 0 11 5.1M5.5 12.5a10 10 0 0 1 3.7-2.3M18.5 12.5a10 10 0 0 0-2.1-1.5M9 16a5 5 0 0 1 6 0M3.5 3.5l17 17" />
          <circle {...S} cx="12" cy="19.5" r="1.3" />
        </symbol>
        <symbol id="l-lock" viewBox="0 0 24 24">
          <rect {...B} x="5" y="10.5" width="14" height="10" rx="3" />
          <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" />
        </symbol>
        <symbol id="l-logout" viewBox="0 0 24 24">
          <path {...B} d="M14 4h3.5A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5H14z" />
          <path d="M10 16.5 5.5 12 10 7.5M5.5 12H15" />
        </symbol>
        <symbol id="l-reset" viewBox="0 0 24 24">
          <circle {...F} cx="12" cy="12" r="7.5" />
          <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5L4.5 8.8" />
          <path d="M4.5 4.5v4.3h4.3" />
        </symbol>
        <symbol id="l-panel" viewBox="0 0 24 24">
          <rect {...F} x="3.5" y="4.5" width="6" height="15" rx="2.5" />
          <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
          <path d="M9.5 4.5v15" />
        </symbol>
        <symbol id="l-info" viewBox="0 0 24 24">
          <circle {...B} cx="12" cy="12" r="8.5" />
          <path d="M12 11v5" />
          <circle {...S} cx="12" cy="8" r="1.1" />
        </symbol>
        <symbol id="l-erase" viewBox="0 0 24 24">
          <path {...B} d="M19 5H10L4 12l6 7h9a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 19 5z" />
          <path d="m16 9.5-5 5M11 9.5l5 5" />
        </symbol>
        <symbol id="l-shift" viewBox="0 0 24 24">
          <path {...B} d="M12 4 4.5 12H9v7h6v-7h4.5z" />
        </symbol>
        <symbol id="l-table" viewBox="0 0 24 24">
          <rect {...F} x="3.5" y="4" width="17" height="5.5" rx="2.5" />
          <rect x="3.5" y="4" width="17" height="16" rx="3" />
          <path d="M3.5 9.5h17M3.5 14.5h17M10 4v16" />
        </symbol>
        <symbol id="l-swap" viewBox="0 0 24 24">
          <path d="M5 8.5h13l-3.5-3.5M19 15.5H6l3.5 3.5" />
        </symbol>
        {/* The station drop on the end screen. */}
        <radialGradient id="drop-g" cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#FF9BBB" />
          <stop offset=".3" stopColor="#F0527F" />
          <stop offset=".72" stopColor="#D81E5B" />
          <stop offset="1" stopColor="#A8134A" />
        </radialGradient>
      </defs>
    </svg>
  );
}
