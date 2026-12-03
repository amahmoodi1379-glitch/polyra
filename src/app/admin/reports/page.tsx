import type { Metadata } from "next";
import { CircleCheck } from "lucide-react";
import Link from "@/components/admin/link";
import { LanguageTabs } from "@/components/admin/language-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { formatNumber, t } from "@/i18n";
import { isolateLatin } from "@/lib/bidi";
import { formatDateTimeFa } from "@/lib/format";
import { formatMobileFa } from "@/lib/phone";
import { requireAdmin } from "@/server/auth/session";
import { pickLanguage } from "@/server/content/languages";
import { pendingReports, reportsText, withCopiedBefore } from "@/server/reports/copy";
import { reportQueue } from "@/server/reports/list";
import { CopyReports } from "./copy-reports";
import { RawAnswer, ReportState } from "./kit";

export const metadata: Metadata = { title: t("admin.reports.title") };

/**
 * «گزارش‌های اشکال» (PRD §13.10): what learners reported from an exercise's feedback, newest first. Nothing is
 * decided here (owner, 3 Dec 2026: content lives in the code): «کپی همه تازه‌ها» takes the reports not sent yet
 * to Claude Code, who fixes the content packs.
 */
export default async function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const language = pickLanguage(params.lang, admin.admin_language);
  const [data, pending] = await Promise.all([reportQueue(language), pendingReports(language)]);
  const rows = await withCopiedBefore(data.rows);

  return (
    <>
      <PageHeader
        title={t("admin.reports.title")}
        lead={t("admin.reports.lead")}
        actions={admin.admin_language === "all" ? <LanguageTabs current={language} path="/admin/reports" /> : null}
      />

      <div className="flex flex-col gap-4">
        {rows.length > 0 ? <CopyAll pending={pending} /> : null}

        {rows.length === 0 ? (
          <p className="bg-surface text-ink-2 rounded-[22px] px-6 py-10 text-center shadow-[var(--shadow-1)]">{t("admin.reports.noneOpen")}</p>
        ) : (
          <ul className="bg-surface divide-line flex flex-col divide-y rounded-[22px] shadow-[var(--shadow-1)]">
            {rows.map((report) => (
              <li key={report.id} data-report-row={report.id}>
                <Link href={`/admin/reports/${report.id}`} className="hover:bg-tint/40 flex flex-col gap-2 px-5 py-4 transition-colors sm:px-6">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <ReportState report={report} />
                    <span className="text-ink text-[15px] font-extrabold">{t(`admin.reports.reasons.${report.reason}`)}</span>
                    <span className="text-ink-3 text-[13px]">
                      {report.item.slug ? t(`admin.library.types.${report.item.slug}`) : report.item.type}
                      {report.code ? ` · ${t("admin.reports.exercise", { code: report.code })}` : ""}
                    </span>
                  </span>
                  <span className="text-ink-2 text-[14px] leading-6">
                    {report.item.title ? isolateLatin(report.item.title) : t("admin.reports.gone")}
                    {report.sentence ? <span className="text-ink-3"> — {isolateLatin(report.sentence.text)}</span> : null}
                  </span>
                  <span className="text-ink-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                    <span>{t("admin.reports.answer")}:</span>
                    <RawAnswer raw={report.raw} />
                    {report.result ? (
                      <>
                        <span className="bg-line-2 size-1 rounded-full" aria-hidden />
                        <span>{t(`admin.reports.result.${report.result as "correct"}`)}</span>
                      </>
                    ) : null}
                    {report.sameItem > 1 ? (
                      <>
                        <span className="bg-line-2 size-1 rounded-full" aria-hidden />
                        <span className="text-bad font-bold">{t("admin.reports.same", { n: formatNumber(report.sameItem) })}</span>
                      </>
                    ) : null}
                  </span>
                  {report.note ? <span className="text-ink text-[13.5px] leading-6">«{report.note}»</span> : null}
                  <span className="text-ink-3 flex flex-wrap items-center gap-x-2 text-[12.5px]">
                    <span className="tabular-nums">{formatDateTimeFa(report.createdAt)}</span>
                    <span className="bg-line-2 size-1 rounded-full" aria-hidden />
                    <span className="tabular-nums">{report.phone ? formatMobileFa(report.phone) : t("admin.reports.deleted")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/** The top of the list: every report not sent yet, in one copy. */
function CopyAll({ pending }: { pending: Awaited<ReturnType<typeof pendingReports>> }) {
  const count = pending.items.length + pending.more;
  if (count === 0) {
    return (
      <p className="bg-surface text-ink-2 flex items-center gap-3 rounded-[22px] px-5 py-4 text-[14.5px] shadow-[var(--shadow-1)] sm:px-6" data-reports-pending="0">
        <CircleCheck className="text-ok size-5 shrink-0" strokeWidth={1.75} aria-hidden />
        {t("admin.reports.allSent")}
      </p>
    );
  }
  const again = pending.items.filter((report) => report.copiedBefore).length;
  return (
    <section
      aria-labelledby="reports-pending"
      className="bg-surface flex flex-col gap-4 rounded-[22px] px-5 py-5 shadow-[var(--shadow-1)] sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-6"
      data-reports-pending={count}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="reports-pending" className="text-ink text-[17px] font-extrabold">
          {t("admin.reports.pending", { count })}
        </h2>
        <p className="text-ink-2 max-w-[60ch] text-[13.5px] leading-6">
          {again > 0 ? `${t("admin.reports.pendingAgain", { count: again })} ` : ""}
          {pending.more > 0 ? `${t("admin.errors.pendingMore", { count: pending.items.length, more: pending.more })} ` : ""}
          {t("admin.reports.pendingHint")}
        </p>
      </div>
      <CopyReports text={reportsText(pending.items, pending.more)} ids={pending.items.map((report) => report.id)} label={t("admin.errors.copyAll")} className="shrink-0" />
    </section>
  );
}
