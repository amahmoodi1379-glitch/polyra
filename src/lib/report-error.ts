/** Each problem goes once per page load; asking again gives the same code back. */
const sent = new Map<string, Promise<string | null>>();
/** At most this many reports from one page load, so a page stuck in a loop cannot flood the list. */
const PAGE_MAX = 30;

/** What a browser report is about: an error, a sound that did not play, or something too slow. */
export type BrowserKind = "browser" | "sound" | "slow";

/**
 * Errors that say nothing about our code: browser extensions, cross-site scripts, layout loops, and a
 * connection that dropped while a page or an answer was on its way (each browser words it its own way:
 * Safari «Error in input stream» and «Load failed», Chrome «network error» and «Failed to fetch»,
 * Firefox «NetworkError …»).
 */
const CONNECTION = [
  /^Error in input stream$/,
  /^(TypeError: )?(network error|Load failed|Failed to fetch)$/i,
  /^NetworkError when attempting to fetch resource\.?$/,
  /^Connection closed\.?$/,
];

/** The connection dropped while something was on its way: nothing in the app to fix. */
export function isConnectionError(error: unknown) {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return CONNECTION.some((pattern) => pattern.test(message));
}

const NOISE = [
  /^Script error\.?$/,
  /ResizeObserver loop/,
  /chrome-extension:\/\//,
  /moz-extension:\/\//,
  /safari-(web-)?extension:\/\//,
  ...CONNECTION,
];

const here = () => (typeof window === "undefined" ? "/" : window.location.pathname);

function describe(error: unknown): { message: string; stack: string } {
  if (error instanceof Error) return { message: error.message || error.name, stack: error.stack ?? "" };
  if (typeof error === "string") return { message: error, stack: "" };
  try {
    return { message: JSON.stringify(error ?? null), stack: "" };
  } catch {
    return { message: String(error), stack: "" };
  }
}

/**
 * Sends an error that happened in this browser to `error_log` (PRD §15.9) and returns its short code,
 * or null when it was not sent.
 */
export function reportError(error: unknown, where = here()): Promise<string | null> {
  const { message, stack } = describe(error);
  return report("browser", message, stack, where);
}

/**
 * Sends a problem that is not a thrown error: a sound that did not play or something too slow. The
 * message says what happened in a way that stays the same each time (numbers are left out when the
 * repeats are grouped); `detail` carries the rest.
 */
export function reportProblem(kind: BrowserKind, message: string, detail = "", where = here()): Promise<string | null> {
  return report(kind, message, detail, where);
}

function report(kind: BrowserKind, message: string, stack: string, where: string): Promise<string | null> {
  if (!message || message === "null" || NOISE.some((pattern) => pattern.test(message) || pattern.test(stack))) return Promise.resolve(null);
  // The same problem with other numbers in it (a time, an id) is the same problem.
  const key = `${kind}|${where}|${message}`.replace(/\d+(\.\d+)?/g, "#");
  const known = sent.get(key);
  if (known) return known;
  if (sent.size >= PAGE_MAX) return Promise.resolve(null);
  const pending = send(kind, message, stack, where);
  sent.set(key, pending);
  return pending;
}

async function send(kind: BrowserKind, message: string, stack: string, where: string): Promise<string | null> {
  try {
    // The page's own fetch, not the watched one (`watch-browser.ts`), so a slow report is not itself reported.
    const response = await (originalFetch ?? fetch)("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, message, stack, where }),
      keepalive: true,
    });
    if (!response.ok) return null;
    return ((await response.json()) as { code?: string }).code ?? null;
  } catch {
    return null;
  }
}

let originalFetch: typeof fetch | null = null;
/** `watch-browser.ts` hands over the browser's fetch before it wraps it. */
export function setReportFetch(original: typeof fetch) {
  originalFetch = original;
}
