import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
 * Round flags for the languages being learned, as in the owner's Polyra lockup (DECISIONS.md 1 Dec 2026).
 * Flag colors are content, like the gender colors, not brand colors. The circle is cut by CSS (`.flag`).
 */
const FLAGS: Record<string, ReactNode> = {
  fr: (
    <>
      <rect width="8" height="24" fill="#0055A4" />
      <rect x="8" width="8" height="24" fill="#FFFFFF" />
      <rect x="16" width="8" height="24" fill="#EF4135" />
    </>
  ),
  de: (
    <>
      <rect width="24" height="8" fill="#000000" />
      <rect y="8" width="24" height="8" fill="#DD0000" />
      <rect y="16" width="24" height="8" fill="#FFCE00" />
    </>
  ),
};

/** A language's round flag; a language without one keeps its Latin monogram («Fr»). */
export function Flag({ code, className }: { code: string; className?: string }) {
  const art = FLAGS[code];
  if (!art) return <span className={cn("monogram lat", className)}>{code.charAt(0).toUpperCase() + code.slice(1)}</span>;
  return (
    <svg viewBox="0 0 24 24" className={cn("flag", className)} aria-hidden="true" focusable="false">
      {art}
      <circle cx="12" cy="12" r="11.4" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.2" />
    </svg>
  );
}
