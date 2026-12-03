import type { Metadata } from "next";
import { DatabaseBackup, Download } from "lucide-react";
import { LanguageTabs } from "@/components/admin/language-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth/session";
import { pickLanguage, type LanguageCode } from "@/server/content/languages";
import { librarySlugs, type LibrarySlug } from "@/server/content/library/slugs";
import { exportCounts } from "@/server/content/transfer/export";
import { savedBackups } from "@/server/backup/jobs";
import { FullBackup } from "./full-backup";

export const metadata: Metadata = { title: t("admin.transfer.title") };

const fileHref = (language: LanguageCode, type: LibrarySlug | "all", format: "csv" | "json") => `/admin/transfer/file?${new URLSearchParams({ lang: language, type, format })}`;

/** «پشتیبان و خروجی» (PRD §13.2): the full backup, and every list as CSV or JSON. Content is not added from here. */
export default async function TransferPage({ searchParams }: PageProps<"/admin/transfer">) {
  const admin = await requireAdmin();
  const language = pickLanguage((await searchParams).lang, admin.admin_language);
  const [counts, saved] = await Promise.all([exportCounts(language), savedBackups()]);
  const languageName = t(`common.languages.${language}`);

  return (
    <>
      <PageHeader
        title={t("admin.transfer.title")}
        lead={t("admin.transfer.lead")}
        actions={admin.admin_language === "all" ? <LanguageTabs current={language} path="/admin/transfer" /> : null}
      />

      <section aria-labelledby="backup" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="backup" className="text-ink text-[19px] font-extrabold">
            {t("admin.transfer.backup.title")}
          </h2>
          <p className="text-ink-2 max-w-[68ch] text-[14.5px] leading-7">{t("admin.transfer.backup.lead")}</p>
        </div>
        <FullBackup saved={saved.map((item) => ({ name: item.name, bytes: item.bytes, at: item.at.toISOString() }))} />
      </section>

      <section aria-labelledby="export" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="export" className="text-ink text-[19px] font-extrabold">
            {t("admin.transfer.export.title")}
          </h2>
          <p className="text-ink-2 max-w-[68ch] text-[14.5px] leading-7">{t("admin.transfer.export.lead")}</p>
        </div>

        <a
          href={fileHref(language, "all", "json")}
          download
          className="bg-surface hover:bg-tint/60 group flex items-center gap-4 rounded-[22px] px-5 py-4 shadow-[var(--shadow-1)] transition-colors sm:px-6"
        >
          <span className="bg-tint text-brand-text grid size-11 shrink-0 place-items-center rounded-[14px]">
            <DatabaseBackup className="size-5" strokeWidth={1.75} aria-hidden />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-ink text-[15.5px] font-extrabold">{t("admin.transfer.export.all", { language: languageName })}</span>
            <span className="text-ink-3 text-[13px] text-balance">{t("admin.transfer.export.allHint")}</span>
          </span>
          <Download className="text-brand-text ms-auto size-5 shrink-0 transition-transform duration-150 group-hover:translate-y-0.5" strokeWidth={2} aria-hidden />
        </a>

        <ul aria-label={t("admin.transfer.export.tableLabel")} className="bg-surface divide-line flex flex-col divide-y rounded-[22px] shadow-[var(--shadow-1)]">
          {librarySlugs.map((slug) => {
            const count = counts[slug];
            const name = t(`admin.library.types.${slug}`);
            return (
              <li key={slug} className="flex items-center gap-4 px-5 py-3 sm:px-6">
                <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-baseline sm:gap-2">
                  <span className={cn("text-[15px] font-bold", count ? "text-ink" : "text-ink-3")}>{name}</span>
                  <span className="text-ink-3 text-[13px] tabular-nums">{count ? t("admin.transfer.export.count", { count }) : t("admin.transfer.export.none")}</span>
                </span>
                <span className="flex shrink-0 gap-1.5">
                  {(["csv", "json"] as const).map((format) =>
                    count ? (
                      <a
                        key={format}
                        href={fileHref(language, slug, format)}
                        download
                        aria-label={t("admin.transfer.export.download", { type: name, format: format.toUpperCase() })}
                        className="border-line-2 text-ink hover:bg-tint hover:text-brand-text flex h-8 items-center gap-1.5 rounded-[10px] border px-2.5 text-[12.5px] font-bold transition-colors"
                      >
                        <Download className="size-3.5" strokeWidth={2.25} aria-hidden />
                        <span dir="ltr">{format.toUpperCase()}</span>
                      </a>
                    ) : (
                      <span key={format} aria-hidden className="border-line text-ink-3/60 flex h-8 items-center gap-1.5 rounded-[10px] border px-2.5 text-[12.5px] font-bold">
                        <Download className="size-3.5" strokeWidth={2.25} />
                        <span dir="ltr">{format.toUpperCase()}</span>
                      </span>
                    ),
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

    </>
  );
}
