"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageOff, ImageUp, Trash2 } from "lucide-react";
import { CopyButton } from "@/components/admin/copy-button";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { removeImage } from "./actions";

type Props = {
  language: string;
  slot: string;
  heading: string;
  code: string;
  prompt: string;
  image: { url: string; width: number; height: number } | null;
};

const ACCEPT = "image/png,image/jpeg,image/webp";

/** One scene: its prompt to copy, its picture, and «بارگذاری» or «عوض کردن». */
export function SceneImage({ language, slot, heading, code, prompt, image }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [removing, startRemove] = useTransition();

  async function upload(file: File) {
    setState("sending");
    setMessage(null);
    try {
      const response = await fetch(`/admin/images/upload?language=${language}&slot=${encodeURIComponent(slot)}`, {
        method: "POST",
        headers: { "content-type": file.type || "application/octet-stream" },
        body: file,
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
      if (!response.ok) {
        setState("error");
        setMessage(
          body.error === "size"
            ? t("admin.images.errorSize")
            : body.error === "image"
              ? t("admin.images.errorImage")
              : body.code
                ? t("admin.images.errorCode", { code: body.code })
                : t("admin.images.errorFailed"),
        );
        return;
      }
      setState("idle");
      router.refresh();
    } catch {
      setState("error");
      setMessage(t("admin.images.errorFailed"));
    }
  }

  return (
    <li className="bg-surface flex flex-col gap-4 rounded-[22px] p-5 shadow-[var(--shadow-1)] md:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-ink text-[17px] font-extrabold">{heading}</h2>
          <span className="text-ink-3 text-[12.5px]" dir="ltr">
            {code}
          </span>
        </div>
        <p className="bg-tint text-ink max-h-44 overflow-y-auto rounded-[14px] px-3.5 py-3 text-left text-[13px] leading-6 whitespace-pre-wrap" dir="ltr" lang="en">
          {prompt}
        </p>
        <CopyButton text={prompt} label={t("admin.images.copy")} variant="secondary" size="sm" />
      </div>

      <div className="flex w-full flex-col items-center gap-2 md:w-56">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- a stored file served as it is, never resized by Next
          <img src={image.url} alt="" width={image.width} height={image.height} className="bg-tint aspect-square w-full max-w-56 rounded-[18px] object-cover" />
        ) : (
          <div className="bg-tint text-ink-3 grid aspect-square w-full max-w-56 place-items-center rounded-[18px]">
            <span className="flex flex-col items-center gap-2 text-[13px]">
              <ImageOff className="size-6" strokeWidth={1.6} aria-hidden />
              {t("admin.images.empty")}
            </span>
          </div>
        )}
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void upload(file);
          }}
        />
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" size="sm" variant={image ? "outline" : "default"} disabled={state === "sending" || removing} onClick={() => input.current?.click()}>
            <ImageUp strokeWidth={1.75} aria-hidden />
            {state === "sending" ? t("admin.images.sending") : image ? t("admin.images.replace") : t("admin.images.upload")}
          </Button>
          {image ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={state === "sending" || removing}
              onClick={() => {
                if (!window.confirm(t("admin.images.removeConfirm"))) return;
                startRemove(async () => {
                  await removeImage(language, slot);
                  router.refresh();
                });
              }}
            >
              <Trash2 strokeWidth={1.75} aria-hidden />
              {t("admin.images.remove")}
            </Button>
          ) : null}
        </div>
        {message ? (
          <p role="alert" className="text-bad text-center text-[13px] leading-6">
            {message}
          </p>
        ) : null}
      </div>
    </li>
  );
}
