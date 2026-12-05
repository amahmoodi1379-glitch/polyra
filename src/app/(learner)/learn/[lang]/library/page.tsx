import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon, type IconName } from "@/components/learn/icons";
import { PageBar } from "@/components/learn/page-bar";
import { formatNumber, t } from "@/i18n";
import { languageParam, requireLearner } from "@/server/learn/guard";
import { homeData } from "@/server/learn/home";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: t("learn.library.title") };
export const dynamic = "force-dynamic";

type Row = { href: string; icon: IconName; title: string; sub: string; count?: number; side?: string; lead?: boolean };

/**
 * «کتابخانه من» (DECISIONS.md 30 Nov 2026): everything the daily session already brings back, gathered
 * in one place to look at. The home has a single way in, so the start button stays the only action there.
 */
export default async function LibraryPage({ params }: PageProps<"/learn/[lang]/library">) {
  const { lang } = await params;
  const language = languageParam(lang);
  if (!language) notFound();
  const user = await requireLearner(`/learn/${language}/library`);
  const data = await homeData(user, language);
  if (!data) redirect(`/start/${language}`);
  const { links } = data;
  const base = `/learn/${language}`;
  const sub = (n: number, text: string) => (n > 0 ? text : t("learn.library.empty"));

  const rows: Row[] = [
    ...(data.path
      ? [
          {
            href: `${base}/path`,
            icon: "l-map" as const,
            title: t("learn.pathMap.title"),
            sub: data.path.next ? t("learn.home.pathLesson", { no: data.path.next, total: data.path.lessons }) : t("learn.home.pathSoon"),
          },
        ]
      : []),
    ...(data.writing && !data.locked
      ? [{ href: `${base}/writing`, icon: "l-type" as const, title: t("learn.library.writingNow"), sub: t("learn.library.writingNowSub", { min: data.writing.min, max: data.writing.max }), lead: true }]
      : []),
    { href: `${base}/notebook`, icon: "l-note", title: t("learn.home.notebook"), sub: sub(links.notebook, t("learn.library.notebookSub")), count: links.notebook },
    { href: `${base}/words`, icon: "l-stack", title: t("learn.home.words"), sub: sub(links.words, t("learn.library.wordsSub")), count: links.words },
    { href: `${base}/lessons`, icon: "l-book", title: t("learn.home.lessons"), sub: sub(links.lessons, t("learn.library.lessonsSub")), count: links.lessons },
    { href: `${base}/texts`, icon: "l-text", title: t("learn.home.texts"), sub: sub(links.texts, t("learn.library.textsSub")), count: links.texts },
    ...(links.phonics
      ? [
          {
            href: `${base}/phonics`,
            icon: "l-spk1" as const,
            title: t("learn.home.phonics"),
            sub: links.phonics.done ? t("learn.home.phonicsDone", { n: links.phonics.total }) : t("learn.home.phonicsCount", { index: links.phonics.index, total: links.phonics.total }),
          },
        ]
      : []),
    ...(links.writings > 0 ? [{ href: `${base}/writings`, icon: "l-type" as const, title: t("learn.home.writings"), sub: t("learn.library.writingsSub"), count: links.writings }] : []),
  ];

  return (
    <main className="app">
      <div className="screen">
        <PageBar title={t("learn.library.title")} back={base} />
        <p className="lead">{t("learn.library.lead")}</p>
        <nav className="card lib-list" aria-label={t("learn.library.title")}>
          {rows.map((row) => (
            <Link key={row.href + row.title} className={cn("lrow", row.lead && "now")} href={row.href}>
              <span className="ico-tile">
                <Icon name={row.icon} />
              </span>
              <span className="txt">
                <b>{row.title}</b>
                <span className="num">{row.sub}</span>
              </span>
              {row.count ? <span className="count num">{formatNumber(row.count)}</span> : null}
              <Icon name="l-back" className="i s fwd chev" />
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
