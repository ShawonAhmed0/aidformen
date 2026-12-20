/**
 * The engraved rosette of banknotes, stamp paper and ID cards, drawn from the
 * same maths: one wavy ring, turned a little at a time until its copies weave.
 * Only the rings are written out; the turns are <use>, so it costs about 4 KB.
 */

/** A closed ring whose radius rises and falls `lobes` times around. */
function ring(radius: number, depth: number, lobes: number) {
  const steps = lobes * 14;
  const points = Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2;
    const r = radius + depth * Math.cos(lobes * angle);
    return `${(r * Math.cos(angle)).toFixed(1)} ${(r * Math.sin(angle)).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

const rings = [
  { id: "guilloche-outer", path: ring(88, 9, 18), turns: 5, lobes: 18, className: "text-ochre-400" },
  { id: "guilloche-middle", path: ring(62, 17, 9), turns: 11, lobes: 9, className: "text-brand-300" },
  { id: "guilloche-inner", path: ring(30, 13, 6), turns: 9, lobes: 6, className: "text-brand-200" },
];

export function Guilloche({ className }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className={className} fill="none">
      <defs>
        {rings.map((r) => (
          <path key={r.id} id={r.id} d={r.path} />
        ))}
      </defs>
      {rings.map((r) => (
        <g key={r.id} className={r.className} stroke="currentColor" strokeWidth="0.3">
          {Array.from({ length: r.turns }, (_, i) => (
            <use key={i} href={`#${r.id}`} transform={`rotate(${((360 / r.lobes / r.turns) * i).toFixed(2)})`} />
          ))}
        </g>
      ))}
    </svg>
  );
}
