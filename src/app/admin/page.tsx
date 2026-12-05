import Link from "@/components/admin/link";
import { ArrowLeft, AudioLines, CircleCheck } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { formatNumber, t } from "@/i18n";
import { isolateLatin } from "@/lib/bidi";
import { requireAdmin } from "@/server/auth/session";
import { isLanguage, languageCodes, type LanguageCode } from "@/server/content/languages";
import { pendingErrorCount } from "@/server/errors-list";
import { attention, type Attention } from "@/server/insights/attention";
import { Overview } from "./overview";

export const dynamic = "force-dynamic";

type Row = {
  key: string;
  text: string;
  /** A quieter second line, for a row that needs to say what to do. */
  detail?: string;
  language: LanguageCode | null;
  action: { href: string; label: string } | null;
  urgent?: boolean;
};

/** What waits in one language: learners' reports to send, content that has not come in, a machine voice that stopped. */
function languageRows(state: Attention): Row[] {
  const { language } = state;
  const rows: Row[] = [];
  const row = (key: string, value: Omit<Row, "key" | "language">) => rows.push({ key: `${language}-${key}`, language, ...value });

  if (state.reports > 0) {
    row("reports", {
      text: t("admin.home.rows.reports", { count: state.reports }),
      action: { href: `/admin/reports?lang=${language}`, label: t("admin.home.actions.copy") },
    });
  }
  if (state.images > 0) {
    row("images", {
      text: t("admin.home.rows.images", { count: state.images }),
      detail: t("admin.home.rows.imagesDetail"),
      action: { href: `/admin/images?lang=${language}`, label: t("admin.home.actions.images") },
    });
  }
  if (state.published === 0) {
    row("empty", {
      text: t("admin.home.rows.empty", { language: t(`common.languages.${language}`) }),
      detail: t("admin.home.rows.emptyDetail"),
      action: null,
    });
  }
  if (state.voice.phase === "unavailable" || (state.voice.phase === "off" && state.voice.waiting > 0)) {
    const broken = state.voice.phase === "unavailable";
    row("voice", {
      text: broken ? t("admin.home.rows.voiceBroken") : t("admin.home.rows.voiceOff", { count: state.voice.waiting }),
      detail: t("admin.home.rows.voiceDetail", { count: state.voice.waiting }),
      action: { href: "/admin/errors?kind=job", label: t("admin.home.actions.errors") },
      urgent: true,
    });
  }
  return rows;
}

/**
 * «خانه» (owner, 3 Dec 2026: content lives in the code and Claude Code writes and fixes it, so the panel only watches):
 * what waits for the owner, which is always something to copy for Claude, then the numbers of the app (PRD §13.2).
 */
export default async function HomePage() {
  const admin = await requireAdmin();
  const scope = admin.admin_language;
  const languages: LanguageCode[] = scope && isLanguage(scope) ? [scope] : [...languageCodes];
  const [errors, states] = await Promise.all([pendingErrorCount(), Promise.all(languages.map((language) => attention(language)))]);

  const rows: Row[] = [
    ...(errors ? [{ key: "errors", text: t("admin.home.rows.errors", { count: errors }), language: null, action: { href: "/admin/errors", label: t("admin.home.actions.copy") } }] : []),
    ...states.flatMap(languageRows),
  ];
  // The machine voice at work: files are made in the background, hours on a new server.
  const making = states.filter((state) => state.voice.waiting > 0 && (state.voice.phase === "working" || state.voice.phase === "idle"));

  return (
    <>
      <PageHeader title={t("admin.home.title")} lead={t("admin.home.lead")} />

      <section aria-labelledby="waiting" className="flex flex-col gap-3" data-home="waiting">
        <h2 id="waiting" className="text-ink text-[17px] font-extrabold">
          {t("admin.home.waiting")}
        </h2>
        {rows.length === 0 ? (
          <p className="bg-surface text-ink-2 flex items-center gap-3 rounded-[22px] px-5 py-4 text-[15px] shadow-[var(--shadow-1)] sm:px-6">
            <CircleCheck className="text-ok size-5 shrink-0" strokeWidth={1.75} aria-hidden />
            {t("admin.home.allGood")}
          </p>
        ) : (
          <ul className="bg-surface rounded-[22px] shadow-[var(--shadow-1)]">
            {rows.map((row, index) => (
              <li
                key={row.key}
                data-home-row={row.key}
                className="border-line flex flex-col gap-3 border-b px-5 py-4 last:border-b-0 sm:flex-row sm:items-center sm:gap-6 sm:px-6"
              >
                <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
                  {row.urgent ? <span className="bg-bad mt-[0.55rem] size-2 shrink-0 self-start rounded-full" aria-hidden /> : null}
                  <div className="min-w-0">
                    <p className="text-ink text-[15.5px] font-bold">
                      {row.language && languages.length > 1 ? <span className="text-ink-3 me-2 text-[13px] font-bold">{t(`common.languages.${row.language}`)}</span> : null}
                      {isolateLatin(row.text)}
                    </p>
                    {row.detail ? <p className="text-ink-2 mt-1 max-w-[62ch] text-[14px] leading-relaxed">{row.detail}</p> : null}
                  </div>
                </div>
                {row.action ? (
                  <Button asChild variant={index === 0 ? "default" : "secondary"} className="w-full shrink-0 sm:w-auto">
                    <Link href={row.action.href}>
                      {row.action.label}
                      <ArrowLeft className="ltr:-scale-x-100" strokeWidth={1.75} aria-hidden />
                    </Link>
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {making.map((state) => (
          <p key={state.language} className="text-ink-2 flex items-center gap-2.5 px-1 text-[14px]" data-home-voice={state.language}>
            <AudioLines className="text-ink-3 size-4.5 shrink-0" strokeWidth={1.75} aria-hidden />
            {t("admin.home.voiceMaking", {
              language: t(`common.languages.${state.language}`),
              made: formatNumber(state.voice.made),
              waiting: formatNumber(state.voice.waiting),
            })}
          </p>
        ))}
      </section>

      <Overview languages={languages} />
    </>
  );
}
