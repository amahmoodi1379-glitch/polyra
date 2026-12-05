import { Prisma } from "@/generated/prisma/client";
import { toAsciiDigits } from "@/lib/phone";
import { db } from "@/server/db";
import { KIND_PREFIX, kindOfWhere, type ErrorGroup, type ErrorKind } from "@/server/error-report";

export const ERRORS_PAGE_SIZE = 20;
/** «کپی همه تازه‌ها» takes at most this many errors at once; the next press takes the rest. */
export const COPY_ALL_MAX = 40;

/** A repeat is stored as "code-XXXX"; the part before the dash is the error's code. */
const CODE = Prisma.sql`split_part(id, '-', 1)`;

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`);

/** The SQL test for one kind: its prefix, or for the server none of the others. */
function kindCondition(kind: ErrorKind): Prisma.Sql {
  if (kind !== "server") return Prisma.sql`"where" LIKE ${`${KIND_PREFIX[kind]}%`}`;
  return Prisma.join(
    Object.values(KIND_PREFIX).map((prefix) => Prisma.sql`"where" NOT LIKE ${`${prefix}%`}`),
    " AND ",
  );
}

/** Each row's kind, worked out in SQL the same way `kindOfWhere` does. */
const KIND_OF_ROW = Prisma.sql`CASE ${Prisma.join(
  Object.entries(KIND_PREFIX).map(([kind, prefix]) => Prisma.sql`WHEN "where" LIKE ${`${prefix}%`} THEN ${kind}`),
  " ",
)} ELSE 'server' END`;

function filters(kind: ErrorKind | null, q: string) {
  const conditions: Prisma.Sql[] = [];
  if (kind) conditions.push(kindCondition(kind));
  if (q) {
    const like = `%${escapeLike(q)}%`;
    conditions.push(Prisma.sql`(${CODE} ILIKE ${like} OR message ILIKE ${like} OR "where" ILIKE ${like})`);
  }
  return conditions;
}

const whereOf = (conditions: Prisma.Sql[]) => (conditions.length ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}` : Prisma.empty);

type GroupRow = { code: string; count: number; users: number; first: Date; last: Date; fresh: number; copied: Date | null };

/** The latest row of each group (its message, stack and place) and the signed-in user's phone. */
async function withDetails(groups: GroupRow[]): Promise<ErrorGroup[]> {
  if (groups.length === 0) return [];
  const latest = await db.$queryRaw<{ code: string; where: string; message: string; stack: string | null; user_id: number | null; request_id: string | null }[]>`
    SELECT DISTINCT ON (${CODE}) ${CODE} AS code, "where", message, stack, user_id, request_id
    FROM error_log
    WHERE ${CODE} IN (${Prisma.join(groups.map((group) => group.code))})
    ORDER BY ${CODE}, ts DESC`;
  const rowOf = new Map(latest.map((row) => [row.code, row]));
  const userIds = [...new Set(latest.flatMap((row) => (row.user_id === null ? [] : [row.user_id])))];
  const phones = new Map((await db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, phone: true } })).map((user) => [user.id, user.phone]));

  return groups.map(({ copied, ...group }) => {
    const row = rowOf.get(group.code)!;
    return {
      ...group,
      copiedAt: copied,
      kind: kindOfWhere(row.where),
      where: row.where,
      message: row.message,
      stack: row.stack,
      requestId: row.request_id,
      phone: row.user_id === null ? null : (phones.get(row.user_id) ?? null),
    };
  });
}

const GROUP_COLUMNS = Prisma.sql`${CODE} AS code, count(*)::int AS count, count(DISTINCT user_id)::int AS users, min(ts) AS first, max(ts) AS last,
  (count(*) FILTER (WHERE copied_at IS NULL))::int AS fresh, max(copied_at) AS copied`;

/**
 * «خطاها» (PRD §15.9): every error once, with how often and since when, newest first. `q` finds a
 * code, a word of the message or a page.
 */
export async function listErrors({ kind = null, q = "", page = 1 }: { kind?: ErrorKind | null; q?: string; page?: number }) {
  const search = toAsciiDigits(q).trim().slice(0, 200);
  const where = whereOf(filters(kind, search));

  const [{ total }] = await db.$queryRaw<{ total: number }[]>`SELECT count(DISTINCT ${CODE})::int AS total FROM error_log ${where}`;
  const pages = Math.max(1, Math.ceil(total / ERRORS_PAGE_SIZE));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);

  const groups = await db.$queryRaw<GroupRow[]>`
    SELECT ${GROUP_COLUMNS}
    FROM error_log ${where}
    GROUP BY 1
    ORDER BY last DESC, code
    LIMIT ${ERRORS_PAGE_SIZE} OFFSET ${(current - 1) * ERRORS_PAGE_SIZE}`;

  return { items: await withDetails(groups), total, page: current, pages, q: search };
}

/**
 * The errors with rows not copied yet, newest first, for «کپی همه تازه‌ها»: at most `limit` of them,
 * how many more wait, and the time of the newest row taken, so marking them copied leaves anything
 * that happens after the page was drawn for the next copy.
 */
export async function pendingErrors(limit = COPY_ALL_MAX) {
  const groups = await db.$queryRaw<GroupRow[]>`
    SELECT ${GROUP_COLUMNS}
    FROM error_log
    WHERE ${CODE} IN (SELECT DISTINCT ${CODE} FROM error_log WHERE copied_at IS NULL)
    GROUP BY 1
    ORDER BY last DESC, code`;
  const taken = groups.slice(0, limit);
  const until = taken.reduce<Date | null>((latest, group) => (latest && latest > group.last ? latest : group.last), null);
  return { items: await withDetails(taken), more: groups.length - taken.length, until };
}

/** How many different errors wait to be copied: the number on «خانه» and beside «کپی همه تازه‌ها». */
export async function pendingErrorCount(): Promise<number> {
  const [{ total }] = await db.$queryRaw<{ total: number }[]>`SELECT count(DISTINCT ${CODE})::int AS total FROM error_log WHERE copied_at IS NULL`;
  return total;
}

/** Marks the rows of these errors up to `until` as copied; a repeat after that stays new. */
export async function markErrorsCopied(codes: string[], until: Date, now = new Date()): Promise<number> {
  if (codes.length === 0) return 0;
  return db.$executeRaw`
    UPDATE error_log SET copied_at = ${now}
    WHERE copied_at IS NULL AND ts <= ${until} AND ${CODE} IN (${Prisma.join(codes)})`;
}

/** How many different errors each tab holds, for the counts beside the tabs. */
export async function errorCounts(): Promise<Record<ErrorKind | "all", number>> {
  const rows = await db.$queryRaw<{ kind: ErrorKind; total: number }[]>`
    SELECT ${KIND_OF_ROW} AS kind, count(DISTINCT ${CODE})::int AS total FROM error_log GROUP BY 1`;
  const counts: Record<ErrorKind | "all", number> = { all: 0, server: 0, browser: 0, sound: 0, slow: 0, job: 0 };
  for (const row of rows) {
    counts[row.kind] = row.total;
    counts.all += row.total;
  }
  return counts;
}
