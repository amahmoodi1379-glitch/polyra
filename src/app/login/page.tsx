import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OctoArt } from "@/components/brand/octo";
import { Wordmark } from "@/components/brand/wordmark";
import { t } from "@/i18n";
import { getCurrentUser } from "@/server/auth/session";
import { LoginFlow } from "./login-flow";

export const metadata: Metadata = { title: t("login.title") };

function safeNext(value: string | string[] | undefined) {
  const next = typeof value === "string" ? value : "/";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const query = await searchParams;
  const next = safeNext(query.next);
  if (await getCurrentUser()) redirect(next);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[400px] flex-col px-5 pt-[max(5vh,24px)] pb-10 sm:justify-center sm:pt-10 sm:pb-[10vh]">
      {/* The welcome (DECISIONS.md 30 Nov 2026): the logo, the octopus and the one promise of the app. */}
      <div className="mb-8 flex flex-col items-center text-center">
        <Wordmark as="p" className="text-brand dark:text-brand-text text-[32px]" />
        <OctoArt kind="book" alt={t("login.art")} className="mt-3 w-[min(168px,44vw)]" />
        <h1 className="mt-3 text-[22px] leading-[1.45] font-extrabold text-balance">{t("login.tagline")}</h1>
        <p className="text-ink-2 mt-1 max-w-[32ch] text-[14px] leading-7 text-pretty">{t("login.taglineSub")}</p>
      </div>
      {query.deleted === "1" ? (
        <p role="status" className="bg-tint text-ink mb-8 rounded-[18px] px-4 py-3 text-[14px] leading-7 font-bold" data-deleted>
          {t("login.deleted")}
        </p>
      ) : null}
      <LoginFlow next={next} />
      <p className="text-ink-3 mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-10 text-[13px] sm:mt-12">
        <Link href="/about" className="hover:text-ink w-fit underline-offset-4 hover:underline">
          {t("about.link")}
        </Link>
        <Link href="/terms" className="hover:text-ink w-fit underline-offset-4 hover:underline">
          {t("terms.title")}
        </Link>
      </p>
    </main>
  );
}
