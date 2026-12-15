"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const facebookPlayer = "https://www.facebook.com/plugins/video.php";

/**
 * One framed video from `toEmbedUrl`.
 *
 * An upright reel or Short gets a 9:16 frame instead of 16:9. Facebook's
 * player also has to be told the frame's size: without width and height it
 * draws a fixed-size player and crops the video to fill the frame, which is
 * what made reels look stretched. So its frame is measured first, and the
 * iframe is loaded once a size is known (again only if the width changes by
 * more than a few pixels, since each new size reloads the player).
 */
export function VideoEmbed({
  src,
  title,
  vertical,
}: {
  src: string;
  title: string;
  vertical: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const sized = src.startsWith(facebookPlayer);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!sized || !element) return;

    const measure = () => {
      const width = Math.round(element.clientWidth);
      const height = Math.round(element.clientHeight);
      if (!width || !height) return;
      setSize((current) =>
        current && Math.abs(current.width - width) < 24 ? current : { width, height }
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [sized]);

  const frameSrc = !sized
    ? src
    : size
      ? `${src}&width=${size.width}&height=${size.height}`
      : null;

  return (
    <div
      ref={box}
      className={cn(
        "overflow-hidden rounded-2xl bg-ink-950",
        vertical ? "mx-auto aspect-[9/16] w-full max-w-[22rem]" : "aspect-video"
      )}
    >
      {frameSrc && (
        <iframe
          src={frameSrc}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="size-full border-0"
        />
      )}
    </div>
  );
}
