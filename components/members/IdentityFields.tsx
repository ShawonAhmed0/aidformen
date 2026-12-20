"use client";

import { useId, useRef } from "react";
import { ExternalLink, FileText, Loader2, Upload } from "lucide-react";

import { membershipCopy } from "@/lib/i18n/membership";
import { idDocumentLabels, idDocumentTypes, type IdDocumentType } from "@/lib/types/members";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "./Select";

type Lang = "bn" | "en";

function FileHint({ id, help, error }: { id: string; help: string; error?: string | null }) {
  return (
    <>
      <p id={`${id}-help`} className="text-xs text-ink-500">
        {help}
      </p>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}

/**
 * The profile form's picker for the proof of identity. It only reports the
 * picked file; the form uploads it. The file input carries no `name`, so
 * FormData never drags the file into a Server Action (1 MB cap).
 */
export function IdDocumentPicker({
  locale,
  required,
  type,
  onType,
  picked,
  busy,
  onView,
  errors,
  onPick,
}: {
  locale: Lang;
  required?: boolean;
  type: IdDocumentType | "";
  onType: (type: IdDocumentType | "") => void;
  /** What is there now: a just-picked file, or the stored one. */
  picked: { name: string; preview: string | null } | "stored" | null;
  busy?: boolean;
  /** Opens the stored document (a signed link); absent while nothing is stored. */
  onView?: () => void;
  errors?: { type?: string | null; doc?: string | null };
  onPick: (file: File) => void;
}) {
  const t = membershipCopy[locale].identity;
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label={t.docType} error={errors?.type}>
        {(props) => (
          <Select
            {...props}
            name="id_document_type"
            value={type}
            onChange={(event) => onType(event.target.value as IdDocumentType | "")}
          >
            <option value="">{t.choose}</option>
            {idDocumentTypes.map((option) => (
              <option key={option} value={option}>
                {idDocumentLabels[option][locale]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <div className="space-y-2">
        <span id={`${id}-label`} className="flex items-center gap-1.5 text-sm font-medium text-ink-700">
          {t.doc}
          {required ? (
            <span className="text-danger" aria-hidden="true">*</span>
          ) : (
            <span className="font-normal text-ink-500">{t.optional}</span>
          )}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            aria-describedby={`${id}-label ${id}-help${errors?.doc ? ` ${id}-error` : ""}`}
            aria-invalid={errors?.doc ? true : undefined}
            onClick={() => input.current?.click()}
          >
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
            {picked ? t.docChange : t.docPick}
          </Button>
          {picked === "stored" && onView && (
            <Button type="button" variant="ghost" onClick={onView}>
              <ExternalLink aria-hidden="true" />
              {t.docView}
            </Button>
          )}
        </div>
        {picked && picked !== "stored" && (
          <div className="flex items-center gap-2 text-sm text-ink-700">
            {picked.preview ? (
              // A local object URL of the picked file.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={picked.preview} alt="" className="h-16 w-auto max-w-40 rounded-md border border-ink-200 object-contain" />
            ) : (
              <FileText className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span className="min-w-0 truncate">{picked.name}</span>
          </div>
        )}
        {picked === "stored" && <p className="text-sm text-success">{t.docUploaded}</p>}
        <FileHint id={id} help={t.docHelp} error={errors?.doc} />
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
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
    </div>
  );
}
