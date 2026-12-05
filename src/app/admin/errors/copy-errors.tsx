"use client";

import { useTransition, type ComponentProps } from "react";
import { CopyButton } from "@/components/admin/copy-button";
import { t } from "@/i18n";
import { markCopied } from "./actions";

type Props = Omit<ComponentProps<typeof CopyButton>, "onCopied" | "failedText"> & {
  /** The errors in `text`, and the time of the newest row it holds. */
  codes: string[];
  until: string;
};

/**
 * Copies errors for Claude Code and then marks them sent, so «کپی همه تازه‌ها» does not take them again. The action's
 * own answer brings the page up to date (it revalidates it); a refresh after it drew the whole page a second time.
 */
export function CopyErrors({ codes, until, ...props }: Props) {
  const [, startTransition] = useTransition();
  return (
    <CopyButton
      {...props}
      failedText={t("admin.errors.copyFailed")}
      onCopied={() =>
        startTransition(async () => {
          await markCopied(codes, until);
        })
      }
    />
  );
}
