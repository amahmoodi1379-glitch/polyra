import { t } from "@/i18n";
import { formatDateTimeFa } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PendingReport } from "@/server/reports/copy";

/** Pieces shared by the «گزارش‌های اشکال» list and a report's own page. */

type CopyState = "new" | "again" | "sent";

export const reportCopyState = (report: Pick<PendingReport, "copiedAt" | "copiedBefore">): CopyState =>
  report.copiedAt ? "sent" : report.copiedBefore ? "again" : "new";

const STATE_CHIP: Record<CopyState, string> = {
  new: "bg-brand text-on-brand",
  again: "bg-bad-soft text-bad",
  sent: "text-ink-3 border-line-2 border",
};

/** Whether the report went to Claude Code: «تازه», «دوباره گزارش شد» (its item was sent before) or «فرستاده شد». */
export function ReportState({ report }: { report: Pick<PendingReport, "copiedAt" | "copiedBefore"> }) {
  const state = reportCopyState(report);
  const at = report.copiedAt ?? report.copiedBefore;
  return (
    <span
      className={cn("flex h-6 items-center rounded-full px-2.5 text-[12px] font-bold whitespace-nowrap", STATE_CHIP[state])}
      title={at ? t("admin.errors.copiedAt", { at: formatDateTimeFa(at) }) : undefined}
      data-copy-state={state}
    >
      {t(`admin.reports.states.${state}`)}
    </span>
  );
}

/** The learner's own answer, in the language's direction. */
export function RawAnswer({ raw }: { raw: string | null }) {
  return raw?.trim() ? (
    <bdi dir="auto" className="lat text-ink font-semibold" data-raw>
      {raw}
    </bdi>
  ) : (
    <span className="text-ink-3">{t("admin.reports.noAnswer")}</span>
  );
}
