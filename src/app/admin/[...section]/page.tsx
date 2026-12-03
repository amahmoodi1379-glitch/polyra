import { redirect } from "next/navigation";

/**
 * Any other panel address, among them the pages that went with content making in the panel (owner,
 * 3 Dec 2026: «ساخت محتوا»، دسته‌ها، «ترتیب»، «داشبورد»), opens «خانه».
 */
export default function OtherPage(): never {
  redirect("/admin");
}
