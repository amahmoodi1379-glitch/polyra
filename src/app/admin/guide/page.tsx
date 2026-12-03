import type { Metadata } from "next";
import Link from "@/components/admin/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { StatusChip, SuspendedChip } from "@/components/admin/status-chip";
import { formatNumber, t } from "@/i18n";
import { isolateLatin } from "@/lib/bidi";
import { parseBlocks, type Block, type Inline } from "@/lib/guide-markup";
import { requireAdmin } from "@/server/auth/session";
import { SectionChips } from "../settings/save-bar";
import { GuideToc } from "./guide-toc";
import { guidePages } from "./links";

export const metadata: Metadata = { title: t("admin.guide.title") };

/** Content is written by Claude Code (owner, 3 Dec 2026): the guide covers editing and watching only. */
const sections = ["glance", "errors", "edit", "statuses", "publish", "audio", "reports", "health", "insights", "rehearse", "engine", "settings", "sales"] as const;
type Section = (typeof sections)[number];
type PlainSection = Exclude<Section, "statuses">;

const path = ["draft", "needs_review", "approved", "published"] as const;
const statuses = [...path, "suspended", "retired"] as const;

/**
 * «راهنمای پنل» (PRD §13.2): every task of the panel in plain Persian. The texts live in fa.json under
 * admin.guide with the small markup of `@/lib/guide-markup`.
 */
export default async function GuidePage() {
  await requireAdmin();
  const toc = sections.map((id) => ({ id, name: t(`admin.guide.sections.${id}.title`) }));

  return (
    <>
      <PageHeader title={t("admin.guide.title")} lead={t("admin.guide.lead")} />

      <div className="lg:hidden">
        <SectionChips label={t("admin.guide.toc")} items={toc.map((item) => ({ ...item, dirty: false }))} />
      </div>

      <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_188px] lg:items-start lg:gap-14">
        <article className="flex min-w-0 flex-col">
          {sections.map((id) => (
            <GuideSection key={id} id={id}>
              {id === "statuses" ? <Statuses /> : <Rich text={t(`admin.guide.sections.${id as PlainSection}.body`)} />}
            </GuideSection>
          ))}
        </article>
        <GuideToc label={t("admin.guide.toc")} items={toc} />
      </div>
    </>
  );
}

function GuideSection({ id, children }: { id: Section; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-line flex scroll-mt-24 flex-col gap-4 border-t py-10 first:border-t-0 first:pt-2 lg:scroll-mt-10">
      <h2 id={`${id}-title`} className="text-ink text-[21px] leading-tight font-extrabold text-balance">
        {t(`admin.guide.sections.${id}.title`)}
      </h2>
      {children}
    </section>
  );
}

function Statuses() {
  return (
    <>
      <Rich text={t("admin.guide.sections.statuses.lead")} />
      <ol aria-hidden className="my-1 flex flex-wrap items-center gap-x-2 gap-y-2">
        {path.map((status, index) => (
          <li key={status} className="flex items-center gap-2">
            {index > 0 ? <ArrowLeft className="text-ink-3 size-4 ltr:rotate-180" strokeWidth={2} /> : null}
            <StatusChip status={status} />
          </li>
        ))}
      </ol>
      <dl className="bg-surface divide-line flex flex-col divide-y rounded-[22px] shadow-[var(--shadow-1)]">
        {statuses.map((status) => (
          <div key={status} className="grid gap-x-6 gap-y-2 px-5 py-4 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:px-6">
            <dt className="flex items-start">{status === "suspended" ? <SuspendedChip /> : <StatusChip status={status} />}</dt>
            <dd className="text-ink text-[15px] leading-7">
              <Inlines items={parseInlineOnly(t(`admin.guide.sections.statuses.items.${status}`))} />
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function parseInlineOnly(text: string): Inline[] {
  const [block] = parseBlocks(text);
  return block?.kind === "p" ? block.inline : [{ kind: "text", text }];
}

function Rich({ text }: { text: string }) {
  return (
    <div className="text-ink flex max-w-[68ch] flex-col gap-3 text-[15px] leading-7">
      {parseBlocks(text).map((block, index) => (
        <RichBlock key={index} block={block} />
      ))}
    </div>
  );
}

function RichBlock({ block }: { block: Block }) {
  if (block.kind === "p") {
    return (
      <p>
        <Inlines items={block.inline} />
      </p>
    );
  }
  const List = block.kind === "ul" ? "ul" : "ol";
  return (
    <List className="flex flex-col gap-2">
      {block.items.map((item, index) => (
        <li key={index} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-1">
          {block.kind === "ul" ? (
            <span className="bg-brand/70 mt-[0.7rem] size-1.5 rounded-full" aria-hidden />
          ) : (
            <span className="text-brand-text font-extrabold tabular-nums" aria-hidden>
              {formatNumber(index + 1)}.
            </span>
          )}
          <span className="min-w-0">
            <Inlines items={item} />
          </span>
        </li>
      ))}
    </List>
  );
}

function Inlines({ items }: { items: Inline[] }) {
  return items.map((item, index) => {
    switch (item.kind) {
      case "text":
        return isolateLatin(item.text);
      case "bold":
        return (
          <strong key={index} className="font-extrabold">
            <Inlines items={item.children} />
          </strong>
        );
      case "button":
        return (
          <span
            key={index}
            className="bg-surface border-line-2 text-ink rounded-[8px] border px-1.5 py-px text-[13.5px] font-bold whitespace-nowrap shadow-[0_1px_0_var(--line-2)]"
          >
            {isolateLatin(item.text)}
          </span>
        );
      case "page": {
        const page = item.page in guidePages ? guidePages[item.page as keyof typeof guidePages] : null;
        if (!page) return item.page;
        return (
          <Link key={index} href={page.href} className="text-brand-text font-bold underline-offset-4 hover:underline">
            «{t(page.label)}»
          </Link>
        );
      }
      case "word":
        return (
          <bdi key={index} dir="ltr" className="lat text-[1.06em]">
            {item.text}
          </bdi>
        );
      case "code":
        return (
          <bdi key={index} dir="ltr" className="bg-tint rounded-[6px] px-1 font-mono text-[0.9em]">
            {item.text}
          </bdi>
        );
    }
  });
}
