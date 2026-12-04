"use client";

import { useRef, useState } from "react";
import { FileText, Loader2, Trash2, UploadCloud } from "lucide-react";

import { uploadDocumentToMedia } from "@/lib/supabase/upload";
import type { MediaFolder } from "@/lib/types/media";
import { cn } from "@/lib/utils";
import { useAdminLocale } from "./AdminLocale";

type DocumentPickerProps = {
    /** Current PDF/Word URL, or null for empty. */
    value: string | null;
    onChange: (url: string | null) => void;
    folder: MediaFolder;
    label?: string;
    helper?: string;
    className?: string;
    /** Refuse Word files: for the post's PDF list. */
    pdfOnly?: boolean;
};

const MAX_BYTES = 10 * 1024 * 1024;

const copy = {
    bn: {
        document: "ডকুমেন্ট",
        wrongType: "শুধু PDF, DOC অথবা DOCX ফাইল দেওয়া যাবে।",
        pdfOnly: "শুধু PDF ফাইল দেওয়া যাবে।",
        tooLarge: "ফাইলের আকার ১০ মেগাবাইটের কম হতে হবে।",
        change: "পরিবর্তন",
        remove: "ফাইল সরান",
        drop: "ডকুমেন্ট টেনে আনুন বা ক্লিক করুন",
        hint: "PDF, DOC, DOCX · সর্বোচ্চ ১০ MB",
        hintPdf: "শুধু PDF · সর্বোচ্চ ১০ MB",
        uploading: "আপলোড হচ্ছে…",
    },
    en: {
        document: "Document",
        wrongType: "Only PDF, DOC or DOCX files are accepted.",
        pdfOnly: "Only PDF files are accepted.",
        tooLarge: "The file must be smaller than 10 MB.",
        change: "Change",
        remove: "Remove file",
        drop: "Drag a document here or click",
        hint: "PDF, DOC, DOCX · up to 10 MB",
        hintPdf: "PDF only · up to 10 MB",
        uploading: "Uploading…",
    },
};

/** Stored names are generated, so show the tail of the object key, not a guess. */
function fileNameFrom(url: string, fallback: string) {
    try {
        return decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "") || fallback;
    } catch {
        return fallback;
    }
}

/**
 * Drag-and-drop PDF/Word field, mirroring ImagePicker so the two read the same in a
 * form. Files go directly to Supabase Storage so Next's 1 MB Server Action
 * body ceiling is never in the upload path; Storage RLS still requires an
 * authenticated administrator and the upload helper re-checks its signature.
 */
export function DocumentPicker({
    value,
    onChange,
    folder,
    label,
    helper,
    className,
    pdfOnly = false,
}: DocumentPickerProps) {
    const t = copy[useAdminLocale()];
    const fieldLabel = label ?? t.document;
    const inputRef = useRef<HTMLInputElement>(null);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [dragging, setDragging] = useState(false);
    // Only known for a file picked this session; a saved URL falls back to its key.
    const [uploadedName, setUploadedName] = useState<string | null>(null);

    const handleFile = async (file: File | undefined | null) => {
        setError(null);
        if (!file) return;

        const lowerName = file.name.toLowerCase();
        if (pdfOnly && file.type !== "application/pdf" && !lowerName.endsWith(".pdf")) {
            setError(t.pdfOnly);
            return;
        }
        const supported =
            file.type === "application/pdf" ||
            file.type === "application/msword" ||
            file.type ===
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
            /\.(pdf|doc|docx)$/.test(lowerName);
        if (!supported) {
            setError(t.wrongType);
            return;
        }
        if (file.size > MAX_BYTES) {
            setError(t.tooLarge);
            return;
        }

        setPending(true);
        const result = await uploadDocumentToMedia(file, folder);
        setPending(false);

        if (result.ok) {
            setUploadedName(file.name);
            onChange(result.url);
        } else {
            setError(result.error);
        }
    };

    return (
        <div className={cn("space-y-2", className)}>
            <span className="flex text-sm font-medium text-ink-700">{fieldLabel}</span>

            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    void handleFile(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                    "relative rounded-xl border-2 border-dashed transition-ui",
                    dragging
                        ? "border-brand-600 bg-brand-50"
                        : "border-ink-300 bg-surface-sunken",
                    error && "border-danger"
                )}
            >
                {value ? (
                    <div className="flex flex-wrap items-center gap-3 p-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                            <FileText className="size-5" aria-hidden="true" />
                        </span>

                        <a
                            href={value}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-w-0 flex-1 truncate text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
                        >
                            {uploadedName ?? fileNameFrom(value, t.document)}
                        </a>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => inputRef.current?.click()}
                                disabled={pending}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-300 bg-surface px-3 text-sm font-medium text-ink-800 transition-ui hover:bg-ink-50 disabled:opacity-60"
                            >
                                <UploadCloud className="size-4" aria-hidden="true" />
                                {t.change}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setUploadedName(null);
                                    onChange(null);
                                    setError(null);
                                }}
                                disabled={pending}
                                className="inline-flex size-9 items-center justify-center rounded-lg border border-ink-300 bg-surface text-danger transition-ui hover:bg-danger-soft disabled:opacity-60"
                                aria-label={t.remove}
                            >
                                <Trash2 className="size-4" />
                            </button>
                        </div>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        disabled={pending}
                        className="flex w-full flex-col items-center justify-center gap-2 px-4 py-7 text-center transition-ui hover:bg-brand-50/50 disabled:opacity-60"
                    >
                        <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                            <FileText className="size-5" aria-hidden="true" />
                        </span>
                        <span className="text-sm font-medium text-ink-700">
                            {t.drop}
                        </span>
                        <span className="text-xs text-ink-500">
                            {pdfOnly ? t.hintPdf : t.hint}
                        </span>
                    </button>
                )}

                {pending && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-xl bg-surface/80 text-sm font-medium text-ink-700 backdrop-blur-sm">
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        {t.uploading}
                    </div>
                )}
            </div>

            <input
                ref={inputRef}
                type="file"
                accept={
                    pdfOnly
                        ? "application/pdf,.pdf"
                        : "application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.pdf,.doc,.docx"
                }
                className="sr-only"
                aria-label={fieldLabel}
                onChange={(e) => {
                    void handleFile(e.target.files?.[0]);
                    // Reset so picking the same file twice still fires onChange.
                    e.target.value = "";
                }}
            />

            {helper && !error && <p className="text-xs text-ink-500">{helper}</p>}

            {error && (
                <p role="alert" className="text-xs font-medium text-danger">
                    {error}
                </p>
            )}
        </div>
    );
}
