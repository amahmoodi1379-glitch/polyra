"use client";

import { useTransition, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { CopyButton } from "@/components/admin/copy-button";
import { t } from "@/i18n";
import { markCopied } from "./actions";

type Props = Omit<ComponentProps<typeof CopyButton>, "onCopied" | "failedText"> & {
  /** The errors in `text`, and the time of the newest row it holds. */
  codes: string[];
  until: string;
};

/** Copies errors for Claude Code and then marks them sent, so «کپی همه تازه‌ها» does not take them again. */
export function CopyErrors({ codes, until, ...props }: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  return (
    <CopyButton
      {...props}
      failedText={t("admin.errors.copyFailed")}
      onCopied={() =>
        startTransition(async () => {
          await markCopied(codes, until);
          router.refresh();
        })
      }
    />
  );
}
