import QRCode from "qrcode";

/**
 * Shapes shared by the member card (canvas, lib/members/id-card.ts) and its
 * samples on /membership (SVG, components/members/SampleCard.tsx), so the two
 * stay alike. All in card units: CR80 at 300 dpi, 1012 × 638. Paths are SVG
 * path data, which canvas reads through Path2D.
 */

export const CARD_W = 1012;
export const CARD_H = 638;

/** A closed ring whose radius rises and falls `lobes` times around, like a banknote's engraving. */
function ring(radius: number, depth: number, lobes: number) {
  const steps = lobes * 14;
  const points = Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * Math.PI * 2;
    const r = radius + depth * Math.cos(lobes * angle);
    return `${(r * Math.cos(angle)).toFixed(1)} ${(r * Math.sin(angle)).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

/** The engraved rosette, in a 200-unit box centred on 0,0: each ring drawn `turns` times, turned a little each time. */
export const rosetteRings = [
  { path: ring(88, 9, 18), turns: 5, lobes: 18 },
  { path: ring(62, 17, 9), turns: 9, lobes: 9 },
  { path: ring(32, 12, 6), turns: 7, lobes: 6 },
].map((r) => ({ ...r, step: 360 / r.lobes / r.turns }));

/** Fine engraved waves behind the navy card, like the ground of a banknote. */
export const waves = Array.from({ length: 10 }, (_, i) => {
  const half = 126.5;
  const lift = 14 + (i % 3) * 4;
  return `M${-((i * 37) % 253)} ${190 + i * 42}q${half / 2} ${-lift} ${half} 0${` t${half} 0`.repeat(10)}`;
});

/** The navy card's silver sweep under the header: a broad soft band and a fine line. */
export const swoosh = { band: "M-20 182C280 120 640 236 1040 152", line: "M-20 176C280 114 640 230 1040 146" };

/** Kind of card, top right, with notched ends; its label is centred on 832, 93. */
export const ribbon = "M690 58H974L958 84L974 110H690L706 84Z";

/** The gold card's navy crown, pointed at the centre, its gold edge and the jewel on the point. */
export const crown = {
  shape: "M25 46Q25 25 46 25H966Q987 25 987 46V150L540 170L506 184L472 170L25 150Z",
  edge: "M25 150L472 170L506 184L540 170L987 150",
  jewel: "M506 172L518 186L506 200L494 186Z",
};

/** The gold card's navy foot band, inside its frame. */
export const goldFoot = { shape: "M25 548H987V592Q987 613 966 613H46Q25 613 25 592Z", top: 548 };

/**
 * A QR as dots with rounded eyes, in module units (n × n). The dots are one
 * path; each eye is a ring 6 wide and a 3-wide centre, drawn by the caller.
 */
export function qrDots(text: string) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const eyes: [number, number][] = [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ];
  const inEye = (row: number, col: number) => eyes.some(([ex, ey]) => col >= ex && col < ex + 7 && row >= ey && row < ey + 7);
  let dots = "";
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (qr.modules.get(row, col) && !inEye(row, col)) dots += `M${col + 0.5} ${row + 0.06}a.44 .44 0 0 1 0 .88a.44 .44 0 0 1 0-.88`;
    }
  }
  return { n, dots, eyes };
}
