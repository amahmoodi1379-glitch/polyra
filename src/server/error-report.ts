/**
 * What kind of problem a row of `error_log` is, read from the start of its `where`: a page in the
 * browser, a sound that did not play, something too slow, or a job the server runs in the background
 * (content packs, machine voice). Every other row is an error on the server.
 */
export const errorKinds = ["server", "browser", "sound", "slow", "job"] as const;
export type ErrorKind = (typeof errorKinds)[number];

/** The start of `where` for each kind but the server's (the server's rows start with anything else). */
export const KIND_PREFIX = { browser: "browser ", sound: "sound ", slow: "slow ", job: "job " } as const satisfies Record<Exclude<ErrorKind, "server">, string>;
const prefixed = Object.entries(KIND_PREFIX) as [Exclude<ErrorKind, "server">, string][];

export const isErrorKind = (value: unknown): value is ErrorKind => errorKinds.includes(value as ErrorKind);
export const kindOfWhere = (where: string): ErrorKind => prefixed.find(([, prefix]) => where.startsWith(prefix))?.[0] ?? "server";
/** `where` without its kind: the page, the route or the job. */
export const placeOfWhere = (where: string) => {
  const kind = kindOfWhere(where);
  return kind === "server" ? where : where.slice(KIND_PREFIX[kind].length);
};

/**
 * Whether the owner has sent this error to Claude Code: never copied, copied and then seen again
 * (so it is not fixed yet), or copied with nothing new since.
 */
export type CopyState = "new" | "again" | "sent";

/** One error and its repeats, as the «خطاها» page lists it. */
export type ErrorGroup = {
  code: string;
  kind: ErrorKind;
  count: number;
  users: number;
  first: Date;
  last: Date;
  where: string;
  message: string;
  stack: string | null;
  requestId: string | null;
  phone: string | null;
  /** Rows not copied yet, and when the error was last copied (null: never). */
  fresh: number;
  copiedAt: Date | null;
};

export const copyStateOf = (group: Pick<ErrorGroup, "fresh" | "copiedAt">): CopyState => (group.fresh === 0 ? "sent" : group.copiedAt ? "again" : "new");

const KIND_TEXT: Record<ErrorKind, string> = {
  server: "on the server",
  browser: "in the browser",
  sound: "sound in the browser",
  slow: "too slow",
  job: "a background job on the server",
};

/** A combined report keeps this many lines of each stack, so a long list still pastes in one piece. */
const STACK_LINES = 40;

function lines(group: ErrorGroup, stackLines?: number): string[] {
  const seen = group.count === 1 ? `once, ${group.last.toISOString()}` : `${group.count} times, first ${group.first.toISOString()}, last ${group.last.toISOString()}`;
  const state = copyStateOf(group);
  const out = [
    `Code: ${group.code}`,
    `Kind: ${group.kind} (${KIND_TEXT[group.kind]})`,
    `Seen: ${seen}${group.users > 0 ? `, signed-in users: ${group.users}` : ""}`,
  ];
  if (state === "again" && group.copiedAt) {
    out.push(`Not fixed: it was copied for you on ${group.copiedAt.toISOString()} and happened ${group.fresh === 1 ? "once" : `${group.fresh} times`} since.`);
  }
  out.push(`Where: ${placeOfWhere(group.where)}`, `Message: ${group.message}`);
  if (group.requestId) out.push(`Digest: ${group.requestId}`);
  if (group.stack) {
    const stack = group.stack.split("\n");
    const kept = stackLines && stack.length > stackLines ? [...stack.slice(0, stackLines), `    … ${stack.length - stackLines} more lines`] : stack;
    out.push(group.kind === "slow" || group.kind === "sound" ? "Details:" : "Stack:", ...kept);
  }
  return out;
}

/**
 * The text «کپی برای Claude Code» copies (PRD §15.9): one line saying what to do, then everything
 * known about the error, so the owner can paste it as it is.
 */
export function errorReport(group: ErrorGroup): string {
  return ["This problem happened in Polyra. Find the cause and fix it.", "", ...lines(group)].join("\n");
}

/** «کپی همه تازه‌ها»: every error not copied yet in one text, each under its own heading. */
export function errorsReport(groups: ErrorGroup[], more = 0): string {
  const again = groups.filter((group) => copyStateOf(group) === "again").length;
  const head = [
    `These ${groups.length === 1 ? "problem" : `${groups.length} problems`} happened in Polyra since the errors were last copied. Find the cause of each and fix it.`,
    again > 0 ? `${again === 1 ? "One of them was" : `${again} of them were`} copied before and happened again, so the earlier fix did not hold.` : null,
    more > 0 ? `${more} more are waiting; they come with the next copy.` : null,
  ].filter((line): line is string => line !== null);
  const blocks = groups.map((group, index) => [`=== ${index + 1}/${groups.length} · ${group.code} ===`, ...lines(group, STACK_LINES)].join("\n"));
  return [...head, "", blocks.join("\n\n")].join("\n");
}
