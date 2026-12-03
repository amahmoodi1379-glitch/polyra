import type { Instrumentation } from "next";

/** Every server error the app does not catch itself goes to `error_log` (PRD §15.9). */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  // The check is replaced at build time, so the database code stays out of the edge bundle.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { recordRequestError } = await import("@/server/request-error");
    await recordRequestError(error, request.headers, context);
  }
};

/**
 * At server start: the learner content of each language is read once in the background, so the first learner after a
 * start or a deploy does not wait for it (src/server/learn/content.ts).
 */
export async function register() {
  // Not while `next build` prerenders pages: there may be no database then.
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build" || process.env.CONTENT_WARMUP === "off") return;
  const { warmContent } = await import("@/server/learn/content");
  setTimeout(() => void warmContent(), 2_000).unref();
}
