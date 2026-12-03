import "@/app/(learner)/learner.css";
import type { Metadata } from "next";
import Link from "@/components/admin/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { LearnerPreview } from "@/components/admin/review/learner-preview";
import { formatNumber, t } from "@/i18n";
import { isolateLatin } from "@/lib/bidi";
import { formatDateTimeFa } from "@/lib/format";
import { formatMobileFa } from "@/lib/phone";
import { requireAdmin } from "@/server/auth/session";
import { reportsText, withCopiedBefore } from "@/server/reports/copy";
import { reportRow } from "@/server/reports/list";
import { reportPreview } from "@/server/reports/preview";
import { CopyReports } from "../copy-reports";
import { RawAnswer, ReportState } from "../kit";

export const metadata: Metadata = { title: t("admin.reports.title") };

/**
 * One report (PRD §13.10): the exercise the way the learner got it, and what they answered and why they reported.
 * Nothing is decided here (owner, 3 Dec 2026): «کپی برای Claude Code» takes it to Claude, who fixes the content packs.
 */
export default async function ReportPage({ params }: PageProps<"/admin/reports/[id]">) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const row = await reportRow(id);
  if (!row) notFound();
  const [report] = await withCopiedBefore([row]);

  const language = report.language;
  const { preview, exact } = await reportPreview(report);

  return (
    <>
      <div className="flex flex-col gap-3">
        <Link
          href={`/admin/reports${language ? `?lang=${language}` : ""}`}
          className="text-ink-3 hover:text-ink -ms-1 inline-flex w-fit items-center gap-1.5 rounded-[10px] px-1 py-1 text-[14px] font-bold transition-colors"
        >
          <ArrowRight className="size-4 ltr:-scale-x-100" strokeWidth={2} aria-hidden />
          {t("admin.reports.back")}
        </Link>
        <PageHeader
          title={t(`admin.reports.reasons.${report.reason}`)}
          actions={
            report.status === "open" ? (
              <CopyReports text={reportsText([report])} ids={[report.id]} label={t("admin.errors.copy")} variant={report.copiedAt ? "secondary" : "default"} />
            ) : null
          }
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px] xl:grid-rows-[auto_1fr] xl:gap-x-8">
        <section className="bg-surface flex min-w-0 flex-col gap-3 rounded-[22px] p-5 shadow-[var(--shadow-1)] xl:col-start-1 xl:row-start-1" data-report={report.id}>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {report.status === "open" ? <ReportState report={report} /> : null}
            <span className="text-ink-3 text-[13px]">
              {report.item.slug ? t(`admin.library.types.${report.item.slug}`) : report.item.type}
              {report.code ? ` · ${t("admin.reports.exercise", { code: report.code })}` : ""}
            </span>
            {report.sameItem > 1 ? <span className="text-bad text-[13px] font-bold">{t("admin.reports.same", { n: formatNumber(report.sameItem) })}</span> : null}
          </p>
          <p className="text-ink text-[17px] leading-7 font-extrabold">{report.item.title ? isolateLatin(report.item.title) : t("admin.reports.gone")}</p>
          {report.sentence ? (
            <p className="text-ink-2 flex flex-col gap-0.5 text-[14.5px] leading-7">
              <bdi dir="auto" className="lat text-ink w-fit">
                {report.sentence.text}
              </bdi>
              {report.sentence.translation ? <span>{report.sentence.translation}</span> : null}
            </p>
          ) : null}
          <dl className="divide-line flex flex-col divide-y text-[14px]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
              <dt className="text-ink-2">{t("admin.reports.answer")}</dt>
              <dd className="flex items-baseline gap-2">
                <RawAnswer raw={report.raw} />
                {report.result ? <span className="text-ink-3 text-[13px]">({t(`admin.reports.result.${report.result as "correct"}`)})</span> : null}
              </dd>
            </div>
            {report.note ? (
              <div className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                <dt className="text-ink-2">{t("admin.reports.note")}</dt>
                <dd className="text-ink">{report.note}</dd>
              </div>
            ) : null}
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
              <dt className="text-ink-2">{t("admin.reports.learner")}</dt>
              <dd className="tabular-nums">
                {report.phone && report.userId ? (
                  <Link href={`/admin/users/${report.userId}`} className="text-brand-text font-bold hover:underline">
                    {formatMobileFa(report.phone)}
                  </Link>
                ) : (
                  t("admin.reports.deleted")
                )}
                <span className="text-ink-3"> · {formatDateTimeFa(report.createdAt)}</span>
              </dd>
            </div>
          </dl>
        </section>

        <aside className="flex min-w-0 flex-col items-center gap-3 xl:sticky xl:top-8 xl:col-start-2 xl:row-span-2 xl:row-start-1" aria-label={t("admin.reports.preview.title")}>
          <p className="text-ink-2 w-full text-[13px] leading-6">{t(exact ? "admin.reports.preview.note" : "admin.reports.preview.notExact")}</p>
          {preview.state === "ready" && language ? (
            <LearnerPreview key={`report-${report.id}`} preview={preview} languageName={t(`common.languages.${language as "fr"}`)} itemKey={`report-${report.id}`} />
          ) : (
            <p className="bg-surface text-ink-2 w-full rounded-[22px] px-5 py-6 text-[14px] leading-7 shadow-[var(--shadow-1)]">{t("admin.reports.gone")}</p>
          )}
        </aside>
      </div>
    </>
  );
}
