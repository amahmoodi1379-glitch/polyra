import { isConnectionError, reportError, reportProblem, setReportFetch } from "@/lib/report-error";

/**
 * What the browser watches beyond thrown errors (PRD §15.9, owner 3 Dec 2026: «خطاها» should hold a
 * wide range of problems): files that did not load, calls the server answered with an error, pages
 * and calls that took too long, and errors written to the console. Every report goes through
 * `reportProblem`, which sends each problem once per page load. Nothing here may break the page.
 */

/** A page that takes longer than this to open, or a call to the server that takes longer to answer, is slow. */
export const SLOW_PAGE_MS = 6000;
export const SLOW_CALL_MS = 5000;

const seconds = (ms: number) => (ms / 1000).toFixed(1);

function sameOrigin(url: string): URL | null {
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.origin === window.location.origin ? parsed : null;
  } catch {
    return null;
  }
}

/** How the network looked when it happened, for slowness: the cause may be the phone's connection. */
function connection(): string {
  const info = (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean } }).connection;
  const parts = [`online: ${navigator.onLine}`];
  if (info?.effectiveType) parts.push(`network: ${info.effectiveType}`);
  if (info?.downlink) parts.push(`downlink: ${info.downlink} Mb/s`);
  if (info?.rtt) parts.push(`round trip: ${info.rtt} ms`);
  if (info?.saveData) parts.push("data saver on");
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches;
  parts.push(`installed app: ${standalone ? "yes" : "no"}`);
  return parts.join(", ");
}

/** A file (script, style, image, sound) that did not load: the error event of the element, caught on the way down. */
function watchFiles() {
  window.addEventListener(
    "error",
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || target === document.documentElement) return;
      const source = (target as HTMLMediaElement).currentSrc || (target as HTMLImageElement).src || (target as HTMLLinkElement).href;
      const url = source ? sameOrigin(source) : null;
      if (!url) return;
      const tag = target.tagName.toLowerCase();
      const sound = tag === "audio" || tag === "video" || tag === "source";
      void reportProblem(sound ? "sound" : "browser", `A ${tag} file did not load: ${url.pathname}`, `${url.pathname}${url.search}\n${connection()}`);
    },
    true,
  );
}

function headerOf(input: RequestInfo | URL, init: RequestInit | undefined, name: string): string | null {
  const headers = init?.headers ?? (input instanceof Request ? input.headers : undefined);
  if (!headers) return null;
  if (headers instanceof Headers) return headers.get(name);
  if (Array.isArray(headers)) return headers.find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1] ?? null;
  const record = headers as Record<string, string>;
  const key = Object.keys(record).find((item) => item.toLowerCase() === name.toLowerCase());
  return key ? record[key] : null;
}

/** What a call to our own server was for, in words Claude Code can follow; null for calls not worth watching. */
function callOf(input: RequestInfo | URL, init: RequestInit | undefined): string | null {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const url = sameOrigin(raw);
  if (!url || url.pathname === "/api/errors" || url.pathname.startsWith("/_next/static/")) return null;
  // Pages fetched ahead of a tap are not waited for by anyone.
  if (headerOf(input, init, "next-router-prefetch")) return null;
  const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
  if (headerOf(input, init, "next-action")) return `Server action on ${url.pathname}`;
  if (headerOf(input, init, "rsc") || url.searchParams.has("_rsc")) return `Opening page ${url.pathname}`;
  if (url.pathname.startsWith("/api/")) return `${method} ${url.pathname}`;
  return null;
}

/** Calls to our server: an answer of 500 or more is an error, an answer after SLOW_CALL_MS is slowness. */
function watchCalls() {
  const original = window.fetch.bind(window);
  setReportFetch(original);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    let call: string | null = null;
    try {
      call = callOf(input, init);
    } catch {
      call = null;
    }
    const started = performance.now();
    const result = original(input, init);
    if (call) {
      const what = call;
      result.then(
        (response) => {
          const ms = performance.now() - started;
          if (response.status >= 500) {
            void reportProblem("browser", `${what} answered ${response.status}`, `status ${response.status} after ${seconds(ms)} s\n${connection()}`);
          } else if (ms > SLOW_CALL_MS && process.env.NODE_ENV === "production") {
            void reportProblem("slow", `${what} took ${seconds(ms)} s to answer`, `status ${response.status}\n${connection()}`);
          }
        },
        (error: unknown) => {
          // A dropped connection is the phone's network; an aborted call was cancelled on purpose.
          if (isConnectionError(error) || (error instanceof DOMException && error.name === "AbortError")) return;
          void reportError(error);
        },
      );
    }
    return result;
  };
}

/** The page itself: how long it took to arrive and to be ready, once it has loaded. */
function watchPageLoad() {
  const check = () => {
    const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (!entry) return;
    const ready = entry.domContentLoadedEventEnd || entry.domInteractive;
    const total = Math.max(entry.loadEventEnd, ready);
    if (total < SLOW_PAGE_MS) return;
    const detail = [
      `server answered after ${seconds(entry.responseStart)} s`,
      `page received after ${seconds(entry.responseEnd)} s`,
      `ready to use after ${seconds(ready)} s`,
      `everything loaded after ${seconds(entry.loadEventEnd)} s`,
      `opened by: ${entry.type}`,
      `page size: ${Math.round((entry.transferSize || entry.encodedBodySize) / 1024)} KB`,
      connection(),
    ].join("\n");
    void reportProblem("slow", `The page took ${seconds(total)} s to open`, detail);
  };
  if (document.readyState === "complete") setTimeout(check, 0);
  else window.addEventListener("load", () => setTimeout(check, 0), { once: true });
}

/** Errors the app or a library only wrote to the console (React's recovered errors among them). */
function watchConsole() {
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    original(...args);
    try {
      const error = args.find((arg) => arg instanceof Error);
      if (error) void reportError(error);
      else if (typeof args[0] === "string" && args[0].trim()) void reportProblem("browser", `Console: ${args[0].slice(0, 300)}`, args.slice(1).map(String).join("\n").slice(0, 2000));
    } catch {
      // Reporting never breaks the page.
    }
  };
}

let started = false;

/**
 * Starts every watcher once (from `instrumentation-client.ts`). Slowness and the console are watched
 * only in the built app: in development every page is slow and React writes warnings to the console.
 */
export function watchBrowser() {
  if (started || typeof window === "undefined") return;
  started = true;
  const built = process.env.NODE_ENV === "production";
  for (const watch of built ? [watchFiles, watchCalls, watchPageLoad, watchConsole] : [watchFiles, watchCalls]) {
    try {
      watch();
    } catch {
      // A browser without one of these still runs the app.
    }
  }
}
