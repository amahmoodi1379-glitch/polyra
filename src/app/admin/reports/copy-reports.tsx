"use client";

import { useTransition, type ComponentProps } from "react";
import { CopyButton } from "@/components/admin/copy-button";
import { t } from "@/i18n";
import { markReportsCopiedAction } from "./actions";

type Props = Omit<ComponentProps<typeof CopyButton>, "onCopied" | "failedText"> & { /** The reports in `text`. */ ids: number[] };

/**
 * Copies learners' reports for Claude Code and then marks them sent, so «کپی همه تازه‌ها» does not take them again. The
 * action's own answer brings the page up to date; a refresh after it drew the page a second time.
 */
export function CopyReports({ ids, ...props }: Props) {
  const [, startTransition] = useTransition();
  return (
    <CopyButton
      {...props}
      failedText={t("admin.errors.copyFailed")}
      onCopied={() =>
        startTransition(async () => {
          await markReportsCopiedAction(ids);
        })
      }
    />
  );
}
