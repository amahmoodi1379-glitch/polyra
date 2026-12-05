"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/session";
import { markErrorsCopied } from "@/server/errors-list";

const CODE = /^E[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

/**
 * After a copy for Claude Code: the copied errors' rows up to `until` count as sent, so «کپی همه
 * تازه‌ها» skips them until they happen again.
 */
export async function markCopied(codes: string[], until: string): Promise<void> {
  await requireAdmin();
  const valid = [...new Set(Array.isArray(codes) ? codes : [])].filter((code) => typeof code === "string" && CODE.test(code)).slice(0, 200);
  const at = new Date(until);
  if (valid.length === 0 || Number.isNaN(at.getTime())) return;
  await markErrorsCopied(valid, at);
  revalidatePath("/admin/errors");
  revalidatePath("/admin");
}
