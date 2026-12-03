import type { Instrumentation } from "next";

/** At server start: errors outside requests go to `error_log` too (PRD §15.9). */
export async function register() {
  // The check is replaced at build time, so the database code stays out of the edge bundle.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { watchProcess } = await import("@/server/process-errors");
    watchProcess();
  }
}

/** Every server error the app does not catch itself goes to `error_log` (PRD §15.9). */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { recordRequestError } = await import("@/server/request-error");
    await recordRequestError(error, request.headers, context);
  }
};
