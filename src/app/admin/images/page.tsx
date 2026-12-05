import type { Metadata } from "next";
import { LanguageTabs } from "@/components/admin/language-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { t } from "@/i18n";
import { requireAdmin } from "@/server/auth/session";
import { pickLanguage } from "@/server/content/languages";
import { sceneImages } from "@/server/content/images";
import { SceneImage } from "./scene-image";

export const metadata: Metadata = { title: t("admin.images.title") };

/**
 * «تصویرها» (PRD §8ج.7): each scene of the A1 path with its ready prompt and its picture. The one page where the panel takes
 * something in (owner, 5 Dec 2026): Claude writes the prompts with the lessons, the owner makes the pictures and uploads them.
 */
export default async function ImagesPage({ searchParams }: PageProps<"/admin/images">) {
  const admin = await requireAdmin();
  const language = pickLanguage((await searchParams).lang, admin.admin_language);
  const rows = await sceneImages(language);
  const missing = rows.filter((row) => !row.image).length;

  return (
    <>
      <PageHeader
        title={t("admin.images.title")}
        lead={t("admin.images.lead")}
        actions={admin.admin_language === "all" ? <LanguageTabs current={language} path="/admin/images" /> : null}
      />
      {rows.length === 0 ? (
        <p className="bg-surface text-ink-2 rounded-[22px] px-6 py-10 text-center shadow-[var(--shadow-1)]">{t("admin.images.none")}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-ink-2 text-[14px]">{missing > 0 ? t("admin.images.missing", { n: missing, total: rows.length }) : t("admin.images.allDone", { total: rows.length })}</p>
          <ol className="flex flex-col gap-4">
            {rows.map((row) => (
              <SceneImage
                key={row.slot}
                language={language}
                slot={row.slot}
                heading={t("admin.images.lesson", { unit: row.unit, lesson: row.lesson, title: row.title })}
                code={row.code}
                prompt={row.prompt}
                image={row.image ? { url: row.image.url, width: row.image.width, height: row.image.height } : null}
              />
            ))}
          </ol>
        </div>
      )}
    </>
  );
}
