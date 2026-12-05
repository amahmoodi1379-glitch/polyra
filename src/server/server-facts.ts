import { readdirSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";

/**
 * What the server's processor and memory were doing, read from Linux itself (the container's cgroup and /proc), so a
 * slow moment in «خطاها» says who used the processor: the app, the machine voice, the content load, or the host holding
 * the whole service back (DECISIONS.md 5 Dec 2026). Every reader returns null where the file is not there (a developer's
 * machine, another system), and nothing here ever throws.
 */

const read = (path: string): string | null => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
};

/** How many processors the service may use (its cgroup quota), or null when it has no limit or none can be read. */
export function processorLimit(): number | null {
  const v2 = read("/sys/fs/cgroup/cpu.max");
  if (v2) {
    const [quota, period] = v2.trim().split(/\s+/);
    return quota === "max" || !Number(period) ? null : Number(quota) / Number(period);
  }
  const quota = Number(read("/sys/fs/cgroup/cpu/cpu.cfs_quota_us"));
  const period = Number(read("/sys/fs/cgroup/cpu/cpu.cfs_period_us"));
  return quota > 0 && period > 0 ? quota / period : null;
}

/** The service's memory in use and its limit, in MB; null where they cannot be read. */
export function serviceMemory(): { usedMb: number; limitMb: number | null } | null {
  const used = Number(read("/sys/fs/cgroup/memory.current") ?? read("/sys/fs/cgroup/memory/memory.usage_in_bytes"));
  if (!used) return null;
  const limitText = (read("/sys/fs/cgroup/memory.max") ?? read("/sys/fs/cgroup/memory/memory.limit_in_bytes"))?.trim();
  const limit = limitText && limitText !== "max" ? Number(limitText) : NaN;
  // cgroup v1 writes a huge number for "no limit".
  return { usedMb: Math.round(used / 1e6), limitMb: Number.isFinite(limit) && limit < 1e15 ? Math.round(limit / 1e6) : null };
}

/** The service's processor time and the time the host held it back, in microseconds (cgroup v2 cpu.stat). */
function cgroupCpu(): { usageUs: number; throttledUs: number } | null {
  const stat = read("/sys/fs/cgroup/cpu.stat");
  if (!stat) return null;
  const value = (name: string) => Number(stat.match(new RegExp(`^${name} (\\d+)`, "m"))?.[1] ?? 0);
  return { usageUs: value("usage_usec"), throttledUs: value("throttled_usec") };
}

/** What a process of the service is, from its command line. */
export function processName(command: string): string {
  if (command.includes("scripts/audio/worker")) return "machine voice";
  if (/\bpiper\b/.test(command)) return "Piper";
  if (command.includes("scripts/content/load")) return "content load";
  if (command.includes("next-server") || command.includes("next start") || command.includes("next/dist/bin/next")) return "app";
  if (command.includes("prisma") || command.includes("scripts/seed")) return "start-up";
  return "other";
}

const TICKS_PER_SECOND = 100;

/** Processor time of every process of the service, in ms, added up by name. */
function processTimes(): Map<string, number> | null {
  let pids: string[];
  try {
    pids = readdirSync("/proc").filter((name) => /^\d+$/.test(name));
  } catch {
    return null;
  }
  const out = new Map<string, number>();
  for (const pid of pids) {
    const stat = read(`/proc/${pid}/stat`);
    const command = read(`/proc/${pid}/cmdline`);
    if (!stat || command === null) continue;
    // Fields after the command's closing bracket: utime and stime are the 12th and 13th of them.
    const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
    const ms = ((Number(fields[11]) || 0) + (Number(fields[12]) || 0)) * (1000 / TICKS_PER_SECOND);
    const name = processName(command.replace(/\0/g, " "));
    out.set(name, (out.get(name) ?? 0) + ms);
  }
  return out;
}

type Sample = { at: number; appUs: number; cgroup: ReturnType<typeof cgroupCpu>; processes: Map<string, number> | null };

function sample(): Sample {
  const usage = process.cpuUsage();
  return { at: Date.now(), appUs: usage.user + usage.system, cgroup: cgroupCpu(), processes: processTimes() };
}

/** The processor during a stretch of time: how much each part of the service used, and how long the host held it back. */
export type ProcessorReport = {
  /** Processors the service may use; null when unlimited or unknown. */
  limit: number | null;
  visible: number;
  /** The real stretch the samples cover (a little wider than asked). */
  spanMs: number;
  /** This app process. */
  appMs: number;
  /** The whole service, when the cgroup says. */
  serviceMs: number | null;
  throttledMs: number | null;
  /** Other parts of the service by name, most first. */
  others: { name: string; ms: number }[];
};

/** Takes a look at the processor every few seconds and keeps the last minutes of it. */
export class ProcessorWatch {
  private samples: Sample[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private everyMs = 2_000,
    private keepMs = 5 * 60_000,
  ) {}

  start() {
    if (this.timer) return;
    this.samples.push(sample());
    this.timer = setInterval(() => {
      this.samples.push(sample());
      const keepFrom = Date.now() - this.keepMs;
      while (this.samples.length > 2 && this.samples[0].at < keepFrom) this.samples.shift();
    }, this.everyMs);
    this.timer.unref?.();
  }

  /** The processor from the last look before `from` to now. */
  between(from: number): ProcessorReport | null {
    const before = [...this.samples].reverse().find((one) => one.at <= from) ?? this.samples[0];
    if (!before) return null;
    const now = sample();
    const others = new Map<string, number>();
    if (before.processes && now.processes) {
      for (const [name, ms] of now.processes) {
        if (name === "app") continue;
        const used = ms - (before.processes.get(name) ?? 0);
        if (used > 0) others.set(name, used);
      }
    }
    return {
      limit: processorLimit(),
      visible: availableParallelism(),
      spanMs: now.at - before.at,
      appMs: Math.round((now.appUs - before.appUs) / 1000),
      serviceMs: before.cgroup && now.cgroup ? Math.round((now.cgroup.usageUs - before.cgroup.usageUs) / 1000) : null,
      throttledMs: before.cgroup && now.cgroup ? Math.round((now.cgroup.throttledUs - before.cgroup.throttledUs) / 1000) : null,
      others: [...others].map(([name, ms]) => ({ name, ms: Math.round(ms) })).sort((a, b) => b.ms - a.ms),
    };
  }
}
