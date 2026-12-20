"use client";

import { useId, useRef } from "react";
import { CheckCircle2, FileText, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PickedFile = { file: File; name: string; preview: string | null };

const fileSize = (bytes: number, locale: "bn" | "en") => {
  const mb = bytes / (1024 * 1024);
  const show = (n: number, digits: number) =>
    n.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN", { maximumFractionDigits: digits });
  return mb >= 1 ? `${show(mb, 1)} MB` : `${show(Math.max(1, bytes / 1024), 0)} KB`;
};

/**
 * One file on the join form: thumbnail, name and size, and a button. Only
 * reports the picked file; the form uploads it once the account exists. The
 * input has no `name`, so FormData never drags the file into a Server Action.
 */
export function UploadRow({
  locale,
  label,
  optional,
  required,
  help,
  icon: Icon,
  round,
  accept,
  picked,
  pickLabel,
  changeLabel,
  addedLabel,
  error,
  onPick,
}: {
  locale: "bn" | "en";
  label: string;
  /** "(optional)", in the page's language. */
  optional?: string;
  required?: boolean;
  help: string;
  icon: LucideIcon;
  round?: boolean;
  accept: string;
  picked: PickedFile | null;
  pickLabel: string;
  changeLabel: string;
  addedLabel: string;
  error?: string | null;
  onPick: (file: File) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-2">
      <p id={`${id}-label`} className="text-sm font-medium text-ink-700">
        {label}{" "}
        {required && (
          <span className="text-danger" aria-hidden="true">
            *
          </span>
        )}
        {optional && <span className="font-normal text-ink-500">{optional}</span>}
      </p>
      <div
        className={cn(
          "flex items-center gap-3 rounded-xl border p-2.5 transition-ui",
          picked ? "border-success-line bg-success-soft" : "border-dashed bg-surface-sunken",
          error ? "border-danger" : !picked && "border-ink-300"
        )}
      >
        <span
          className={cn(
            "relative flex size-12 shrink-0 items-center justify-center overflow-hidden border border-ink-200 bg-surface text-ink-400",
            round ? "rounded-full" : "rounded-md"
          )}
        >
          {picked?.preview ? (
            // A local object URL of the picked file, which next/image can't load.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picked.preview} alt="" className="size-full object-cover" />
          ) : picked ? (
            <FileText className="size-5" aria-hidden="true" />
          ) : (
            <Icon className="size-5" aria-hidden="true" />
          )}
        </span>

        <div id={`${id}-state`} className="min-w-0 flex-1" aria-live="polite">
          {picked ? (
            <>
              <p className="truncate text-sm font-medium text-ink-900">{picked.name}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-500">
                {fileSize(picked.file.size, locale)}
                <span className="inline-flex items-center gap-1 font-medium text-success">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  {addedLabel}
                </span>
              </p>
            </>
          ) : (
            <p className="text-xs text-ink-500">{help}</p>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          className="px-4 text-sm"
          aria-describedby={`${id}-label ${id}-state${error ? ` ${id}-error` : ""}`}
          aria-invalid={error ? true : undefined}
          onClick={() => input.current?.click()}
        >
          {picked ? changeLabel : pickLabel}
        </Button>
        <input
          ref={input}
          type="file"
          accept={accept}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onPick(file);
          }}
        />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
