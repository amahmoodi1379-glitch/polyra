import Link from "@/components/admin/link";
import { ArrowLeft, CircleCheck } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { isolateLatin } from "@/lib/bidi";
import { requireAdmin } from "@/server/auth/session";
import {
  isLanguage,
  languageCodes,
  type LanguageCode,
} from "@/server/content/languages";
import { pendingErrorCount } from "@/server/errors-list";
import { attention, type Attention } from "@/server/insights/attention";
import { Overview } from "./overview";
import { reviewHref } from "./review/links";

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

/** "A1، A2 و B1" */
function listFa(items: string[]) {
  return items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join("، ")} ${t("admin.home.and")} ${items.at(-1)}`;
}

/** What waits in one language, most pressing first: learners' reports, then anything that keeps content from them. */
function languageRows(state: Attention): Row[] {
  const { language } = state;
  const name = t(`common.languages.${language}`);
  const rows: Row[] = [];
  const row = (
    key: string,
    text: string,
    action: Row["action"],
    urgent = false,
    detail?: string,
  ) =>
    rows.push({
      key: `${language}-${key}`,
      text,
      detail,
      language,
      action,
      urgent,
    });

  if (state.reports.open) {
    row(
      "reports",
      state.reports.high
        ? t("admin.home.rows.reportsHigh", {
            count: state.reports.open,
            high: state.reports.high,
          })
        : t("admin.home.rows.reports", { count: state.reports.open }),
      {
        href: `/admin/reports?lang=${language}`,
        label: t("admin.home.actions.reports"),
      },
      state.reports.high > 0,
    );
  }
  if (state.published === 0) {
    row(
      "empty",
      t("admin.home.rows.empty", { language: name }),
      null,
      false,
      t("admin.home.rows.emptyDetail"),
    );
  } else if (state.closedLevels.length) {
    row(
      "closed",
      t("admin.home.rows.closed", {
        levels: listFa(state.closedLevels),
        language: name,
        count: state.closedLevels.length,
      }),
      {
        href: `/admin/publish?lang=${language}`,
        label: t("admin.home.actions.open"),
      },
    );
  } else if (!state.live) {
    row("live", t("admin.home.rows.notLive", { language: name }), {
      href: `/admin/publish?lang=${language}`,
      label: t("admin.home.actions.publish"),
    });
  }
  if (
    state.voice.phase === "unavailable" ||
    (state.voice.phase === "off" && state.voice.waiting > 0)
  ) {
    const broken = state.voice.phase === "unavailable";
    row(
      "voice",
      broken
        ? t("admin.home.rows.voiceBroken")
        : t("admin.home.rows.voiceOff", { count: state.voice.waiting }),
      {
        href: `/admin/audio?lang=${language}&tab=machine`,
        label: t("admin.home.actions.voice"),
      },
      true,
      broken
        ? t("admin.home.rows.voiceBrokenDetail", { count: state.voice.waiting })
        : undefined,
    );
  }
  if (state.approved) {
    row("publish", t("admin.home.rows.publish", { count: state.approved }), {
      href: `/admin/publish?lang=${language}`,
      label: t("admin.home.actions.publish"),
    });
  }
  if (state.reviewing) {
    row("review", t("admin.home.rows.review", { count: state.reviewing }), {
      href: reviewHref({ language }),
      label: t("admin.home.actions.review"),
    });
  }
  const open = state.open.candidates + state.open.suspects;
  if (open) {
    row("resolve", t("admin.home.rows.resolve", { count: open }), {
      href: `/admin/resolve?lang=${language}`,
      label: t("admin.home.actions.resolve"),
    });
  }
  if (state.open.duplicates) {
    row(
      "duplicates",
      t("admin.home.rows.duplicates", { count: state.open.duplicates }),
      {
        href: `/admin/resolve?lang=${language}#duplicates`,
        label: t("admin.home.actions.resolve"),
      },
    );
  }
  return rows;
}

/**
 * «خانه» (owner, 3 Dec 2026: content is written by Claude Code, so the panel only edits and watches):
 * what waits for the owner, then the numbers of the app (PRD §13.2 «داشبورد»).
 */
export default async function HomePage() {
  const admin = await requireAdmin();
  const scope = admin.admin_language;
  const languages: LanguageCode[] =
    scope && isLanguage(scope) ? [scope] : [...languageCodes];
  const [errors, states] = await Promise.all([
    pendingErrorCount(),
    Promise.all(languages.map((language) => attention(language))),
  ]);

  const rows: Row[] = [
    ...(errors
      ? [
          {
            key: "errors",
            text: t("admin.home.rows.errors", { count: errors }),
            language: null,
            action: {
              href: "/admin/errors",
              label: t("admin.home.actions.errors"),
            },
          },
        ]
      : []),
    ...states.flatMap(languageRows),
  ];

  return (
    <>
      <PageHeader title={t("admin.home.title")} lead={t("admin.home.lead")} />

      <section
        aria-labelledby="waiting"
        className="flex flex-col gap-3"
        data-home="waiting"
      >
        <h2 id="waiting" className="text-ink text-[17px] font-extrabold">
          {t("admin.home.waiting")}
        </h2>
        {rows.length === 0 ? (
          <p className="bg-surface text-ink-2 flex items-center gap-3 rounded-[22px] px-5 py-4 text-[15px] shadow-[var(--shadow-1)] sm:px-6">
            <CircleCheck
              className="text-ok size-5 shrink-0"
              strokeWidth={1.75}
              aria-hidden
            />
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
                  {row.urgent ? (
                    <span
                      className="bg-bad mt-[0.55rem] size-2 shrink-0 self-start rounded-full"
                      aria-hidden
                    />
                  ) : null}
                  <div className="min-w-0">
                    <p className="text-ink text-[15.5px] font-bold">
                      {row.language && languages.length > 1 ? (
                        <span className="text-ink-3 me-2 text-[13px] font-bold">
                          {t(`common.languages.${row.language}`)}
                        </span>
                      ) : null}
                      {isolateLatin(row.text)}
                    </p>
                    {row.detail ? (
                      <p className="text-ink-2 mt-1 max-w-[62ch] text-[14px] leading-relaxed">
                        {row.detail}
                      </p>
                    ) : null}
                  </div>
                </div>
                {row.action ? (
                  <Button
                    asChild
                    variant={index === 0 ? "default" : "secondary"}
                    className="w-full shrink-0 sm:w-auto"
                  >
                    <Link href={row.action.href}>
                      {row.action.label}
                      <ArrowLeft
                        className="ltr:-scale-x-100"
                        strokeWidth={1.75}
                        aria-hidden
                      />
                    </Link>
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Overview languages={languages} />
    </>
  );
}
