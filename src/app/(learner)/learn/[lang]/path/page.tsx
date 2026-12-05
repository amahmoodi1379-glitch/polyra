import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBar } from "@/components/learn/page-bar";
import { formatNumber, t } from "@/i18n";
import { cn } from "@/lib/utils";
import { languageParam, requireLearner } from "@/server/learn/guard";
import { myPath } from "@/server/learn/lists";

export const metadata: Metadata = { title: t("learn.pathMap.title") };
export const dynamic = "force-dynamic";

const Star = () => (
  <svg viewBox="0 0 24 24" className="star" aria-hidden="true" focusable="false">
    <path d="M12 3.6c.4 0 .8.2 1 .6l2.1 4.3 4.7.7c.9.1 1.3 1.2.6 1.9l-3.4 3.3.8 4.7c.2.9-.8 1.6-1.6 1.2L12 18.1l-4.2 2.2c-.8.4-1.8-.3-1.6-1.2l.8-4.7-3.4-3.3c-.7-.7-.3-1.8.6-1.9l4.7-.7 2.1-4.3c.2-.4.6-.6 1-.6z" />
  </svg>
);

/**
 * «مسیر من» (PRD §8ج.6): the A1 path's units and lessons, the finished ones with a star and the next one marked. It only
 * shows where the learner is: the start button brings the next lesson, so nothing here is pressed to study (owner, 5 Dec 2026).
 */
export default async function PathPage({ params }: PageProps<"/learn/[lang]/path">) {
  const { lang } = await params;
  const language = languageParam(lang);
  if (!language) notFound();
  const user = await requireLearner(`/learn/${language}/path`);
  const base = `/learn/${language}`;
  const map = await myPath(user, language);

  return (
    <main className="app">
      <div className="screen">
        <PageBar title={t("learn.pathMap.title")} back={base} />
        {map ? (
          <div className="pmap">
            <p className="pmap-lead">{t("learn.pathMap.lead")}</p>
            {map.units.map((unit) => (
              <section key={unit.no} className="card pmap-unit" aria-labelledby={`unit-${unit.no}`}>
                <h2 id={`unit-${unit.no}`}>
                  <small className="num">{t("learn.pathMap.unit", { no: unit.no })}</small>
                  {unit.title}
                </h2>
                <p>{unit.canDo}</p>
                <ol>
                  {unit.lessons.map((lesson) => (
                    <li key={lesson.id} className={cn("pmap-lesson", lesson.done && "done", lesson.next && "next")}>
                      <span className="pmap-mark num" aria-hidden="true">
                        {lesson.done ? <Star /> : formatNumber(lesson.no)}
                      </span>
                      <span className="txt">
                        <b>{lesson.title}</b>
                        <span>{lesson.canDo}</span>
                      </span>
                      {lesson.done ? (
                        <span className="sr-only">{t("learn.pathMap.done")}</span>
                      ) : lesson.next ? (
                        <span className="tag">{t("learn.pathMap.next")}</span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </section>
            ))}
            {map.soon ? <p className="pmap-soon">{t("learn.pathMap.soon")}</p> : null}
          </div>
        ) : (
          <p className="lead">{t("learn.pathMap.none")}</p>
        )}
      </div>
    </main>
  );
}
