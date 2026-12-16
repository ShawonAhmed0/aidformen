import { cn } from "@/lib/utils";

export type SparkPoint = {
  /** The period in words, for the hover title ("March 2026"). */
  name: string;
  value: number;
  /** The value as shown ("৳১,২০০", "১২"). */
  display: string;
};

const W = 120;
const H = 32;

/**
 * A stat card's small trend: a line for a running total, columns for amounts
 * per period. No axes; each period has a hover title, and the whole carries
 * one spoken summary, since the card's figure is what is read first.
 */
export function Sparkline({
  points,
  kind,
  label,
  className,
}: {
  points: SparkPoint[];
  kind: "line" | "columns";
  /** Spoken summary; without one the line is decoration beside a figure that says it. */
  label?: string;
  className?: string;
}) {
  if (points.length < 2) return null;
  const max = Math.max(...points.map((p) => p.value), 1);
  const step = W / points.length;
  const y = (v: number) => H - 2 - (v / max) * (H - 4);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("h-8 w-full overflow-visible", className)}
    >
      {kind === "line" ? (
        <>
          <path
            d={`M0 ${H} ${points.map((p, i) => `L${(i + 0.5) * step} ${y(p.value)}`).join(" ")} L${W} ${H} Z`}
            className="fill-brand-100"
          />
          <polyline
            points={points.map((p, i) => `${(i + 0.5) * step},${y(p.value)}`).join(" ")}
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            className="stroke-brand-700"
          />
        </>
      ) : (
        points.map((p, i) => (
          <rect
            key={i}
            x={i * step + step * 0.15}
            width={step * 0.7}
            y={p.value ? y(p.value) : H - 1}
            height={p.value ? H - y(p.value) : 1}
            rx={0.6}
            className={p.value ? "fill-brand-600" : "fill-ink-200"}
          />
        ))
      )}
      {points.map((p, i) => (
        <rect key={`hit-${i}`} x={i * step} width={step} y={0} height={H} fill="transparent">
          <title>{`${p.name}: ${p.display}`}</title>
        </rect>
      ))}
    </svg>
  );
}
