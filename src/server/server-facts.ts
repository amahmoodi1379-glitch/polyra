import { readdirSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { parseProcessorList } from "./processor-plan";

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

/**
 * A file of the service's own cgroup: cgroup v2 (one tree) when `controller` is null, else v1's folder of that
 * controller. The service's own folder from /proc/self/cgroup is tried first (only "/" inside a container that has its
 * own view), then the top folder.
 */
function cgroupFile(controller: string | null, name: string): string | null {
  const own = read("/proc/self/cgroup")
    ?.split("\n")
    .map((line) => line.split(":"))
    .find(([, controllers, path]) => path !== undefined && (controller === null ? controllers === "" : controllers.split(",").includes(controller)))?.[2];
  const base = controller === null ? "/sys/fs/cgroup" : `/sys/fs/cgroup/${controller}`;
  return (own && own !== "/" ? read(`${base}${own}/${name}`) : null) ?? read(`${base}/${name}`);
}

/** The service's processor share: quota and period in microseconds, or null when it has no limit or none can be read. */
function processorShare(): { quota: number; period: number } | null {
  const v2 = cgroupFile(null, "cpu.max");
  if (v2) {
    const [quota, period] = v2.trim().split(/\s+/);
    return quota === "max" || !(Number(period) > 0) ? null : { quota: Number(quota), period: Number(period) };
  }
  const quota = Number(cgroupFile("cpu", "cpu.cfs_quota_us"));
  const period = Number(cgroupFile("cpu", "cpu.cfs_period_us"));
  return quota > 0 && period > 0 ? { quota, period } : null;
}

/** How many processors the service may use (its cgroup quota), or null when it has no limit or none can be read. */
export function processorLimit(): number | null {
  const share = processorShare();
  return share ? share.quota / share.period : null;
}

/** The processors this process may run on (Cpus_allowed_list), or null where it cannot be read. */
export function allowedProcessors(): number[] | null {
  const list = read("/proc/self/status")?.match(/^Cpus_allowed_list:\s*(\S+)/m)?.[1];
  return list ? parseProcessorList(list) : null;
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

/**
 * The service's processor time in microseconds, and how many of the host's periods (a tenth of a second each, usually)
 * there were and in how many the service used up its share and was held back until the next (cpu.stat). The held-back
 * time in the same file is added up over every processor of the machine, so it is not used.
 */
function cgroupCpu(): { usageUs: number; periods: number; held: number } | null {
  const v2 = cgroupFile(null, "cpu.stat");
  const stat = v2 ?? cgroupFile("cpu", "cpu.stat");
  if (!stat) return null;
  const value = (name: string) => Number(stat.match(new RegExp(`^${name} (\\d+)`, "m"))?.[1] ?? 0);
  // cgroup v1 keeps the processor time apart, in nanoseconds.
  const usageUs = v2 ? value("usage_usec") : Math.round(Number(cgroupFile("cpuacct", "cpuacct.usage") ?? 0) / 1000);
  return { usageUs, periods: value("nr_periods"), held: value("nr_throttled") };
}

/** The length of the host's period for the share, in ms. */
function periodMs(): number | null {
  const share = processorShare();
  return share ? share.period / 1000 : null;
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
  /** The host's periods in the stretch, and in how many the service used up its share and waited for the next. */
  periods: { all: number; held: number; periodMs: number | null } | null;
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
      periods:
        before.cgroup && now.cgroup && now.cgroup.periods > before.cgroup.periods
          ? { all: now.cgroup.periods - before.cgroup.periods, held: now.cgroup.held - before.cgroup.held, periodMs: periodMs() }
          : null,
      others: [...others].map(([name, ms]) => ({ name, ms: Math.round(ms) })).sort((a, b) => b.ms - a.ms),
    };
  }
}
