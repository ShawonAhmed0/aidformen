"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { CardThemeProbe, readTheme } from "@/components/members/IdCardView";
import { canvasBlob, drawIdCard, type CardData } from "@/lib/members/id-card";

/**
 * The front of the card this member would get, drawn by the same code as the
 * member's own card page, so the preview can't drift from the real design.
 */
export function MemberCardPreview({
  data,
  alt,
  preparing,
  failed,
}: {
  data: CardData;
  alt: string;
  preparing: string;
  failed: string;
}) {
  const probe = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    (async () => {
      try {
        const drawn = await drawIdCard(data, readTheme(probe.current!));
        const blob = await canvasBlob(drawn.front);
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      } catch (problem) {
        console.error("[card-preview]", problem);
        if (!cancelled) setError(true);
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [data]);

  return (
    <div>
      <CardThemeProbe probeRef={probe} />
      {error ? (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {failed}
        </p>
      ) : src ? (
        // A blob of the drawn canvas: next/image can't load it.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          width={1012}
          height={638}
          className="aspect-[1012/638] w-full rounded-xl shadow-md ring-1 ring-ink-200"
        />
      ) : (
        <p
          role="status"
          className="flex aspect-[1012/638] w-full items-center justify-center gap-2 rounded-xl bg-surface-sunken text-sm text-ink-500"
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          {preparing}
        </p>
      )}
    </div>
  );
}
