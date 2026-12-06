/**
 * Which processors the app and the work beside it (the start-up content load, the machine voice) run on
 * (docker-entrypoint.sh, DECISIONS.md 6 Dec 2026).
 *
 * The host gives the whole service a share of the processor (0.35 of one in Dec 2026), and every process in it draws on
 * that one share. The lowest priority (nice 19) only counts between processes waiting for the same processor: Piper on
 * one processor and the app on another each ran as fast as they could until the share was used up, so Piper took two
 * thirds of it while pages waited. When the share is small, the app and the background work therefore run on the same
 * processor, where the app wins nearly every moment it wants; Node's helper threads then also stay on that processor
 * instead of using up the share all at once on many. The last processors of the list are used, since the first one
 * usually also serves the machine's own interrupts.
 */
export type ProcessorPlan = {
  /** The processors the app and the content load may use; null leaves them free. */
  app: number[] | null;
  /** The one processor the machine voice uses. */
  voice: number;
};

/** The plan for a service that may use `limit` processors (null: no limit) and may run on `allowed`. */
export function processorPlan(limit: number | null, allowed: number[]): ProcessorPlan | null {
  if (allowed.length === 0) return null;
  // Below two processors the voice could take the whole share of a second one, so everything shares one processor;
  // from two on the app keeps at least one for itself beside the voice's.
  const count = limit === null ? null : limit < 2 ? 1 : Math.ceil(limit - 1e-9);
  const app = count === null || count >= allowed.length ? null : allowed.slice(-count);
  return { app, voice: (app ?? allowed).at(-1)! };
}

/** `0-3,8,10-11` (Cpus_allowed_list, taskset) as a list of processor numbers. */
export function parseProcessorList(list: string): number[] {
  const out: number[] = [];
  for (const part of list.trim().split(",")) {
    const [from, to = from] = part.split("-").map((one) => Number(one));
    if (!Number.isInteger(from) || !Number.isInteger(to) || part === "") continue;
    for (let cpu = from; cpu <= to; cpu++) out.push(cpu);
  }
  return out;
}
