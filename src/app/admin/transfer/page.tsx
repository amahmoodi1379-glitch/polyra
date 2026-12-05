import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { t } from "@/i18n";
import { requireAdmin } from "@/server/auth/session";
import { savedBackups } from "@/server/backup/jobs";
import { FullBackup } from "./full-backup";

export const metadata: Metadata = { title: t("admin.transfer.title") };

/**
 * «پشتیبان» (PRD §13.2): the full backup and putting one back. The content lists are not exported any more: content
 * lives in the content packs in the code (owner, 3 Dec 2026).
 */
export default async function TransferPage() {
  await requireAdmin();
  const saved = await savedBackups();

  return (
    <>
      <PageHeader title={t("admin.transfer.title")} lead={t("admin.transfer.lead")} />

      <section aria-labelledby="backup" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="backup" className="text-ink text-[19px] font-extrabold">
            {t("admin.transfer.backup.title")}
          </h2>
          <p className="text-ink-2 max-w-[68ch] text-[14.5px] leading-7">{t("admin.transfer.backup.lead")}</p>
        </div>
        <FullBackup
          saved={saved.map((item) => ({
            name: item.name,
            bytes: item.bytes,
            at: item.at.toISOString(),
          }))}
        />
      </section>
    </>
  );
}
