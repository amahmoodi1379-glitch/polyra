"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/session";
import { removeSceneImage } from "@/server/content/images";

/** «حذف تصویر»: the scene shows without a picture until another is uploaded. */
export async function removeImage(language: string, slot: string) {
  await requireAdmin();
  if (language !== "fr" && language !== "de") return false;
  const removed = await removeSceneImage(language, slot);
  revalidatePath("/admin/images");
  return removed;
}
