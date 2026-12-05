import { reportError } from "@/lib/report-error";
import { watchBrowser } from "@/lib/watch-browser";

// Errors outside React's error screens (event handlers, timers, promises nobody waited for) go to
// `error_log` too (PRD §15.9), with files that did not load, failed or slow calls to the server, slow
// pages and console errors (`watch-browser.ts`). Reporting never throws, so it cannot break the page it watches.
try {
  window.addEventListener("error", (event) => {
    // A file that did not load has no error and no message; `watchBrowser` reports it with its address.
    if (event.error === undefined && !event.message) return;
    void reportError(event.error ?? event.message);
  });
  window.addEventListener("unhandledrejection", (event) => void reportError(event.reason));
  watchBrowser();
} catch {
  // A browser without these events still runs the app.
}
