"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { canvasBlob } from "@/lib/members/id-card";
import { drawReceipt, receiptPdf, type ReceiptData } from "@/lib/members/receipt";
import { CardThemeProbe, readTheme, saveBlob } from "./IdCardView";

/** A payment's receipt, with its PDF and image downloads. */
export function ReceiptView({
  data,
  fileName,
  labels,
}: {
  data: ReceiptData;
  fileName: string;
  labels: { preparing: string; failed: string; downloadPdf: string; downloadPng: string };
}) {
  const probe = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<{ canvas: HTMLCanvasElement; src: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    (async () => {
      try {
        const canvas = await drawReceipt(data, readTheme(probe.current!));
        const blob = await canvasBlob(canvas);
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setDrawn({ canvas, src: url });
      } catch (problem) {
        console.error("[receipt]", problem);
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [data]);

  const download = async (kind: "pdf" | "png") => {
    if (!drawn) return;
    setBusy(true);
    try {
      saveBlob(kind === "pdf" ? await receiptPdf(drawn.canvas) : await canvasBlob(drawn.canvas), `${fileName}.${kind}`);
    } catch (problem) {
      console.error("[receipt]", problem);
      toast.error(labels.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative space-y-3">
      <CardThemeProbe probeRef={probe} />

      {/* The picture's words, for a screen reader. */}
      <dl className="sr-only">
        {[
          { label: data.title, value: data.status.text },
          ...data.rows,
          { label: data.total.label, value: [data.total.value, data.total.note].filter(Boolean).join(", ") },
        ].map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>

      {failed ? (
        <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
          {labels.failed}
        </p>
      ) : drawn ? (
        // A blob of the drawn canvas: next/image can't load it.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={drawn.src}
          alt=""
          width={drawn.canvas.width}
          height={drawn.canvas.height}
          className="h-auto w-full rounded-lg shadow-md ring-1 ring-ink-200"
        />
      ) : (
        <p
          role="status"
          className="flex aspect-[900/1150] w-full items-center justify-center gap-2 rounded-lg bg-surface text-sm text-ink-600 ring-1 ring-ink-200"
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          {labels.preparing}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Button type="button" disabled={!drawn || busy} onClick={() => void download("pdf")}>
          <FileDown aria-hidden="true" />
          {labels.downloadPdf}
        </Button>
        <Button type="button" variant="outline" disabled={!drawn || busy} onClick={() => void download("png")}>
          <Download aria-hidden="true" />
          {labels.downloadPng}
        </Button>
      </div>
    </div>
  );
}
