import { cn } from "@/lib/utils";

/**
 * The only ornament on the site's navy surfaces (/join, the membership pages,
 * the "Read more" rail):
 * light falling from above, too soft to read as a shape. It replaced an
 * engraved rosette the client found distracting (Dec 2026).
 */
export function BandGlow({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-0 bg-radial-[ellipse_70%_90%_at_50%_0%] from-brand-800/80 via-brand-900/30 to-transparent",
        className
      )}
    />
  );
}
