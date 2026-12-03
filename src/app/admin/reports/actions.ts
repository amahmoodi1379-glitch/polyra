"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/session";
import { markReportsCopied } from "@/server/reports/copy";

/** After «کپی همه تازه‌ها» or one report's «کپی»: those reports went to Claude Code and are not copied again. */
export async function markReportsCopiedAction(ids: number[]): Promise<number> {
  await requireAdmin();
  const valid = Array.isArray(ids) ? ids.filter((id) => Number.isInteger(id) && id > 0).slice(0, 200) : [];
  const changed = await markReportsCopied(valid);
  revalidatePath("/admin/reports", "layout");
  revalidatePath("/admin");
  return changed;
}
