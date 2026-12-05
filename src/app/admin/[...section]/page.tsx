import { redirect } from "next/navigation";

/**
 * Any other panel address opens «خانه», among them the pages that went when the panel stopped making and
 * editing content (owner, 3 Dec 2026: «همه محتوا»، «صدا»، «انتشار»، «بازبینی»، «موارد منتظر تصمیم»، the CSV export).
 */
export default function OtherPage(): never {
  redirect("/admin");
}
