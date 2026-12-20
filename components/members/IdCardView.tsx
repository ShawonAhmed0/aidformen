"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileDown, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";

import {
  CARD_MM,
  canvasBlob,
  cardPdf,
  cardPng,
  drawIdCard,
  type CardData,
  type CardTheme,
  type DrawnCard,
} from "@/lib/members/id-card";
import { Button } from "@/components/ui/button";

type Labels = {
  frontLabel: string;
  backLabel: string;
  downloadPdf: string;
  downloadPng: string;
  print: string;
  preparing: string;
  failed: string;
  printHint: string;
  alt: string;
};

// Each swatch takes one design-system token; the card reads them back so it
// carries no colour of its own.
const swatches = {
  brand950: "text-brand-950",
  brand900: "text-brand-900",
  brand800: "text-brand-800",
  brand700: "text-brand-700",
  brand200: "text-brand-200",
  brand100: "text-brand-100",
  brand50: "text-brand-50",
  gold50: "text-gold-50",
  gold100: "text-gold-100",
  gold200: "text-gold-200",
  gold300: "text-gold-300",
  gold400: "text-gold-400",
  gold500: "text-gold-500",
  gold600: "text-gold-600",
  gold700: "text-gold-700",
  gold800: "text-gold-800",
  ink900: "text-ink-900",
  ink600: "text-ink-600",
  ink500: "text-ink-500",
  ink300: "text-ink-300",
  ink200: "text-ink-200",
  ink100: "text-ink-100",
  ink50: "text-ink-50",
  white: "text-white",
  warning: "text-warning",
  warningSoft: "text-warning-soft",
  success: "text-success",
  successSoft: "text-success-soft",
  danger: "text-danger",
  dangerSoft: "text-danger-soft",
} as const satisfies Record<keyof CardTheme["colors"], string>;

export function readTheme(root: HTMLElement): CardTheme {
  const colors = {} as CardTheme["colors"];
  for (const key of Object.keys(swatches) as (keyof typeof swatches)[]) {
    const el = root.querySelector<HTMLElement>(`[data-swatch="${key}"]`);
    colors[key] = el ? getComputedStyle(el).color : "black";
  }
  const font = (selector: string) => {
    const el = root.querySelector<HTMLElement>(selector);
    return el ? getComputedStyle(el).fontFamily : "sans-serif";
  };
  return { colors, display: font("[data-font=display]"), sans: font("[data-font=sans]") };
}

/** Hidden token swatches the card and the receipt read their colours and fonts from. */
export function CardThemeProbe({ probeRef }: { probeRef: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={probeRef} aria-hidden="true" className="pointer-events-none absolute size-0 overflow-hidden opacity-0">
      {Object.entries(swatches).map(([key, cls]) => (
        <span key={key} data-swatch={key} className={cls} />
      ))}
      <span data-font="display" className="font-display" />
      <span data-font="sans" className="font-sans" />
    </div>
  );
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Prints both sides at card size from a bare frame, without the site's header and footer. */
async function printCard(card: DrawnCard, title: string) {
  const [front, back] = await Promise.all([canvasBlob(card.front), canvasBlob(card.back)]);
  const urls = [URL.createObjectURL(front), URL.createObjectURL(back)];
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.position = "fixed";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  document.body.append(frame);
  const doc = frame.contentDocument!;
  doc.title = title;
  const style = doc.createElement("style");
  style.textContent = `@page { size: ${CARD_MM.width}mm ${CARD_MM.height}mm; margin: 0 }
    html, body { margin: 0 }
    img { display: block; width: ${CARD_MM.width}mm; height: ${CARD_MM.height}mm; break-after: page }`;
  doc.head.append(style);
  const loads = urls.map(
    (src) =>
      new Promise<void>((resolve) => {
        const img = doc.createElement("img");
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = src;
        doc.body.append(img);
      })
  );
  await Promise.all(loads);
  frame.contentWindow!.focus();
  frame.contentWindow!.print();
  setTimeout(() => {
    frame.remove();
    urls.forEach((url) => URL.revokeObjectURL(url));
  }, 60_000);
}

export function IdCardView({ data, labels, fileName }: { data: CardData; labels: Labels; fileName: string }) {
  const themeRoot = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState<DrawnCard | null>(null);
  const [previews, setPreviews] = useState<{ front: string; back: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<"pdf" | "png" | "print" | null>(null);

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    (async () => {
      try {
        const drawn = await drawIdCard(data, readTheme(themeRoot.current!));
        const [front, back] = await Promise.all([canvasBlob(drawn.front), canvasBlob(drawn.back)]);
        if (cancelled) return;
        urls.push(URL.createObjectURL(front), URL.createObjectURL(back));
        setCard(drawn);
        setPreviews({ front: urls[0], back: urls[1] });
      } catch (error) {
        console.error("[id-card]", error);
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [data]);

  const run = async (kind: "pdf" | "png" | "print") => {
    if (!card) return;
    setBusy(kind);
    try {
      if (kind === "pdf") saveBlob(await cardPdf(card), `${fileName}.pdf`);
      else if (kind === "png") saveBlob(await cardPng(card, readTheme(themeRoot.current!).colors.white), `${fileName}.png`);
      else await printCard(card, fileName);
    } catch (error) {
      console.error("[id-card]", error);
      toast.error(labels.failed);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <CardThemeProbe probeRef={themeRoot} />

      {failed ? (
        <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
          {labels.failed}
        </p>
      ) : !previews ? (
        <p role="status" className="flex items-center gap-2 text-sm text-ink-600">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          {labels.preparing}
        </p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {(["front", "back"] as const).map((side) => (
            <figure key={side} className="space-y-2">
              {/* A blob of the drawn canvas: next/image can't load it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previews[side]}
                alt={side === "front" ? labels.alt : ""}
                width={1012}
                height={638}
                className="aspect-[1012/638] w-full rounded-xl shadow-md ring-1 ring-ink-200"
              />
              <figcaption className="text-center text-xs text-ink-500">
                {side === "front" ? labels.frontLabel : labels.backLabel}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="button" disabled={!card || busy !== null} onClick={() => void run("pdf")}>
          {busy === "pdf" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <FileDown aria-hidden="true" />}
          {labels.downloadPdf}
        </Button>
        <Button type="button" variant="outline" disabled={!card || busy !== null} onClick={() => void run("png")}>
          {busy === "png" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
          {labels.downloadPng}
        </Button>
        <Button type="button" variant="outline" disabled={!card || busy !== null} onClick={() => void run("print")}>
          {busy === "print" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Printer aria-hidden="true" />}
          {labels.print}
        </Button>
      </div>
      <p className="text-xs text-ink-500">{labels.printHint}</p>
    </div>
  );
}
