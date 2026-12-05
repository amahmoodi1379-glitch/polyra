import type { Instrumentation } from "next";

/**
 * At server start: errors outside requests go to `error_log` too (PRD §15.9), and the learner content of each language
 * is read once in the background, so the first learner after a start or a deploy does not wait for it
 * (src/server/learn/content.ts).
 */
export async function register() {
  // The check is replaced at build time, so the database code stays out of the edge bundle.
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { watchProcess } = await import("@/server/process-errors");
  watchProcess();
  // Not while `next build` prerenders pages: there may be no database then.
  if (process.env.NEXT_PHASE === "phase-production-build" || process.env.CONTENT_WARMUP === "off") return;
  const { warmContent } = await import("@/server/learn/content");
  setTimeout(() => void warmContent(), 2_000).unref();
}

/** Every server error the app does not catch itself goes to `error_log` (PRD §15.9). */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { recordRequestError } = await import("@/server/request-error");
    await recordRequestError(error, request.headers, context);
  }
};
