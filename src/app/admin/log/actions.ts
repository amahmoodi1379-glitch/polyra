"use server";

import { revalidatePath } from "next/cache";
import { ACCOUNT_ENTITY } from "@/server/accounts";
import { requireAdmin } from "@/server/auth/session";
import { SALES_ENTITY } from "@/server/billing/admin";
import { isSettingRow, revertChange, type RevertResult } from "@/server/content/library/revert";
import { db } from "@/server/db";
import { logError } from "@/server/errors";

export type RevertOutcome = RevertResult | { state: "failed" };

/**
 * «برگردان» on one row of the change log (PRD §13.2): settings, accounts and sales only. Content rows are not
 * put back from the panel, since content lives in the code (owner, 3 Dec 2026).
 */
export async function revertAction(logId: number): Promise<RevertOutcome> {
  const admin = await requireAdmin();
  if (!Number.isInteger(logId) || logId <= 0) return { state: "failed" };
  const row = await db.adminLog.findUnique({ where: { id: logId }, select: { entity: true } });
  if (!row || !(isSettingRow(row) || row.entity === ACCOUNT_ENTITY || row.entity === SALES_ENTITY)) return { state: "failed" };
  try {
    const result = await revertChange(logId, admin.id);
    if (result.state === "reverted") revalidatePath("/admin", "layout");
    return result;
  } catch (error) {
    await logError("log.revert", error, { userId: admin.id });
    return { state: "failed" };
  }
}
