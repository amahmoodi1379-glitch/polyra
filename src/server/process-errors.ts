import { logError } from "@/server/errors";
import { leftEarly } from "@/server/request-error";

let watching = false;

/**
 * Errors of the server process outside any request: a promise nobody waited for, or an error nothing
 * caught (PRD §15.9). Next.js keeps the server running and only logs them; these listeners also put them
 * in «خطاها». The monitor event changes nothing about how Node handles the error.
 */
export function watchProcess() {
  if (watching) return;
  watching = true;
  process.on("unhandledRejection", (reason) => {
    if (leftEarly(reason)) return;
    void logError("server promise nobody waited for", reason).catch(() => undefined);
  });
  process.on("uncaughtExceptionMonitor", (error) => {
    // A request whose browser went away mid-way ("aborted", seen nine times on 5 Dec 2026 while the server was stuck):
    // the person's network or patience, not our code.
    if (leftEarly(error)) return;
    void logError("server uncaught error", error).catch(() => undefined);
  });
}
