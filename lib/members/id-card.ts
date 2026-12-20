/**
 * Draws the membership ID card in the browser.
 *
 * Canvas text goes through the browser's own shaping, which is the only
 * reliable way to set Bengali here: server PDF libraries break its conjuncts
 * (see the Reports page note in CLAUDE.md). The card is drawn once at print
 * resolution and every output — preview, PNG, PDF, print — uses those pixels,
 * so they can't drift apart.
 *
 * The design matches the samples on /membership (SampleCard): navy for a
 * general member, struck gold for a lifetime one. Their shared shapes live in
 * card-art.ts; everything else about the layout is in drawFront / drawBack.
 */

import { CARD_H, CARD_W, crown, goldFoot, qrDots, ribbon, rosetteRings, swoosh, waves } from "./card-art";

/** ISO/IEC 7810 ID-1 (bank card), 85.6 × 54 mm, at 300 dpi. */
export const CARD_MM = { width: 85.6, height: 54 } as const;
const W = CARD_W;
const H = CARD_H;

export type CardData = {
  locale: "bn" | "en";
  lifetime: boolean;
  name: string;
  otherName: string | null;
  designation: string | null;
  memberCode: string;
  district: string | null;
  bloodGroup: string | null;
  /** Already formatted for the locale; null for lifetime. */
  validUntil: string | null;
  photoUrl: string | null;
  logoUrl: string;
  /**
   * Absolute, or a path resolved against the page's own host. Null where the
   * card is only previewed (a receipt, the payment queue): its QR tile is left
   * blank rather than carry a code that checks nothing.
   */
  verifyUrl: string | null;
  /** Written across the front of a card that isn't valid yet, so a saved copy can't pass for one. */
  stamp?: string;
  text: {
    org: string;
    orgOther: string;
    kind: string;
    memberId: string;
    designation: string;
    district: string;
    blood: string;
    validUntil: string;
    lifetimeValid: string;
    scan: string;
    backNote: string;
    tagline: string;
  };
};

/** Token colours and font stacks, read from the page so the card follows the design system. */
export type CardTheme = {
  colors: Record<
    | "brand950"
    | "brand900"
    | "brand800"
    | "brand700"
    | "brand200"
    | "brand100"
    | "brand50"
    | "gold50"
    | "gold100"
    | "gold200"
    | "gold300"
    | "gold400"
    | "gold500"
    | "gold600"
    | "gold700"
    | "gold800"
    | "ink900"
    | "ink600"
    | "ink500"
    | "ink300"
    | "ink200"
    | "ink100"
    | "ink50"
    | "white"
    | "warning"
    | "warningSoft"
    | "success"
    | "successSoft"
    | "danger"
    | "dangerSoft",
    string
  >;
  display: string;
  sans: string;
};

export type DrawnCard = { front: HTMLCanvasElement; back: HTMLCanvasElement };

export function loadImage(src: string, crossOrigin: boolean): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    // Without CORS the photo would taint the canvas and every export would throw.
    if (crossOrigin) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Draws `img` into the box, cropped to fill it (CSS object-fit: cover). */
export function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

/** Sets the largest font size (down to `min`) at which `text` fits `maxWidth` on `lines` lines. */
export function fitLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: (size: number) => string,
  maxWidth: number,
  start: number,
  min: number,
  lines: number
): { size: number; lines: string[] } {
  for (let size = start; size >= min; size -= 2) {
    ctx.font = font(size);
    const wrapped = wrap(ctx, text, maxWidth);
    if (wrapped.length <= lines && wrapped.every((line) => ctx.measureText(line).width <= maxWidth)) {
      return { size, lines: wrapped };
    }
  }
  ctx.font = font(min);
  const wrapped = wrap(ctx, text, maxWidth).slice(0, lines);
  return { size: min, lines: wrapped };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function canvas() {
  const el = document.createElement("canvas");
  el.width = W;
  el.height = H;
  const ctx = el.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");
  ctx.textBaseline = "alphabetic";
  return { el, ctx };
}

type Colors = CardTheme["colors"];

/** The site's host for the foot of the card; verifyUrl is already absolute by the time a side is drawn. */
const siteHost = (data: CardData) => new URL(data.verifyUrl ?? window.location.origin).host;
type Stops = [number, string][];

/** A swatch's `rgb(r, g, b)` at an opacity, for gradient stops that fade out. */
function fade(color: string, opacity: number) {
  const n = color.match(/[\d.]+/g);
  return n && n.length >= 3 ? `rgba(${n[0]}, ${n[1]}, ${n[2]}, ${opacity})` : color;
}

function linear(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stops: Stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

/** Struck metal: light and shade bands across the card. */
const goldMetal = (c: Colors): Stops => [
  [0, c.gold400],
  [0.18, c.gold200],
  [0.4, c.gold500],
  [0.56, c.gold300],
  [0.74, c.gold100],
  [0.9, c.gold400],
  [1, c.gold600],
];
/** Gold leaf on edges and lettering, top to bottom. */
const goldLeaf = (c: Colors): Stops => [
  [0, c.gold100],
  [0.5, c.gold300],
  [1, c.gold500],
];
const silver = (c: Colors): Stops => [
  [0, c.ink50],
  [0.5, c.ink300],
  [1, c.ink100],
];

function drawRosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string, opacity: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 200, size / 200);
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.35;
  for (const ring of rosetteRings) {
    const path = new Path2D(ring.path);
    for (let k = 0; k < ring.turns; k++) {
      ctx.save();
      ctx.rotate((ring.step * k * Math.PI) / 180);
      ctx.stroke(path);
      ctx.restore();
    }
  }
  ctx.restore();
}

/** The ground both sides share: navy with engraved waves, or gold with a rosette and a double frame. */
function drawGround(ctx: CanvasRenderingContext2D, c: Colors, gold: boolean) {
  if (gold) {
    ctx.fillStyle = linear(ctx, 0, 0, W, H * 0.7, goldMetal(c));
    ctx.fillRect(0, 0, W, H);
    drawRosette(ctx, 700, 360, 560, c.gold700, 0.25);
    roundedRect(ctx, 16, 16, 980, 606, 28);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = fade(c.gold800, 0.7);
    ctx.stroke();
    roundedRect(ctx, 25, 25, 962, 588, 21);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = fade(c.gold50, 0.8);
    ctx.stroke();
    return;
  }
  ctx.fillStyle = linear(ctx, 0, 0, W, H, [
    [0, c.brand700],
    [0.5, c.brand900],
    [1, c.brand950],
  ]);
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.strokeStyle = fade(c.white, 0.07);
  ctx.lineWidth = 1.4;
  for (const d of waves) ctx.stroke(new Path2D(d));
  ctx.restore();
}

/** The band along the foot: the site's address on the left, the foundation's line on the right. */
function drawFoot(ctx: CanvasRenderingContext2D, c: Colors, gold: boolean, host: string, tagline: string, sans: (size: number, weight?: number) => string) {
  let baseline: number;
  if (gold) {
    ctx.fillStyle = linear(ctx, 0, goldFoot.top, 0, 613, [
      [0, c.brand900],
      [1, c.brand950],
    ]);
    ctx.fill(new Path2D(goldFoot.shape));
    ctx.strokeStyle = linear(ctx, 0, goldFoot.top - 2, 0, goldFoot.top + 2, goldLeaf(c));
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(25, goldFoot.top);
    ctx.lineTo(987, goldFoot.top);
    ctx.stroke();
    baseline = 591;
  } else {
    ctx.fillStyle = fade(c.brand950, 0.6);
    ctx.fillRect(0, 556, W, H - 556);
    ctx.strokeStyle = linear(ctx, 0, 0, W, 0, [
      [0, fade(c.ink200, 0)],
      [0.5, fade(c.ink100, 0.9)],
      [1, fade(c.ink200, 0)],
    ]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 556);
    ctx.lineTo(W, 556);
    ctx.stroke();
    baseline = 605;
  }
  ctx.font = sans(22, 600);
  ctx.fillStyle = gold ? c.gold200 : c.brand100;
  ctx.fillText(host, gold ? 52 : 48, baseline);
  ctx.save();
  ctx.textAlign = "right";
  ctx.font = sans(22);
  ctx.fillStyle = gold ? linear(ctx, 0, baseline - 20, 0, baseline + 4, goldLeaf(c)) : c.brand100;
  ctx.fillText(tagline, gold ? 960 : 964, baseline);
  ctx.restore();
}

/** The QR as dots with rounded eyes (card-art's qrDots), `size` square. */
function drawQr(ctx: CanvasRenderingContext2D, url: string, x: number, y: number, size: number, color: string) {
  const { n, dots, eyes } = qrDots(url);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / n, size / n);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.fill(new Path2D(dots));
  for (const [ex, ey] of eyes) {
    roundedRect(ctx, ex + 0.5, ey + 0.5, 6, 6, 1.8);
    ctx.stroke();
    roundedRect(ctx, ex + 2, ey + 2, 3, 3, 0.9);
    ctx.fill();
  }
  ctx.restore();
}

/** The logo in a ring of silver or gold leaf. */
function drawLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null, cx: number, cy: number, r: number, ring: CanvasGradient) {
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = ring;
  ctx.fill();
  if (!logo) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  drawCover(ctx, logo, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

function drawFront(
  data: CardData,
  theme: CardTheme,
  photo: HTMLImageElement | null,
  logo: HTMLImageElement | null
): HTMLCanvasElement {
  const { el, ctx } = canvas();
  const c = theme.colors;
  const gold = data.lifetime;
  const display = (size: number, weight = 700) => `${weight} ${size}px ${theme.display}`;
  const sans = (size: number, weight = 400) => `${weight} ${size}px ${theme.sans}`;

  drawGround(ctx, c, gold);
  if (gold) {
    ctx.fillStyle = linear(ctx, 0, 25, 0, 184, [
      [0, c.brand900],
      [1, c.brand950],
    ]);
    ctx.fill(new Path2D(crown.shape));
    const leaf = linear(ctx, 0, 150, 0, 200, goldLeaf(c));
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.stroke(new Path2D(crown.edge));
    ctx.fillStyle = leaf;
    ctx.fill(new Path2D(crown.jewel));
  } else {
    ctx.save();
    ctx.lineWidth = 12;
    ctx.strokeStyle = fade(c.white, 0.06);
    ctx.stroke(new Path2D(swoosh.band));
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = linear(ctx, 0, 0, W, 0, [
      [0, fade(c.ink200, 0)],
      [0.5, fade(c.ink100, 0.9)],
      [1, fade(c.ink200, 0)],
    ]);
    ctx.stroke(new Path2D(swoosh.line));
    ctx.restore();
  }

  // Header: logo, the foundation's name in both languages, the kind of card.
  const head = gold ? { cx: 104, cy: 88, x: 180, y: 90 } : { cx: 100, cy: 84, x: 176, y: 86 };
  drawLogo(ctx, logo, head.cx, head.cy, 53, linear(ctx, 0, head.cy - 60, 0, head.cy + 60, gold ? goldLeaf(c) : silver(c)));
  ctx.fillStyle = gold ? linear(ctx, 0, head.y - 34, 0, head.y + 6, goldLeaf(c)) : c.white;
  const org = fitLines(ctx, data.text.org, (s) => display(s), 680 - head.x, 38, 26, 1);
  ctx.fillText(org.lines[0] ?? "", head.x, head.y);
  ctx.fillStyle = gold ? c.gold200 : c.brand200;
  const orgOther = fitLines(ctx, data.text.orgOther, (s) => sans(s), 680 - head.x, 22, 16, 1);
  ctx.fillText(orgOther.lines[0] ?? "", head.x, head.y + 38);

  ctx.fillStyle = linear(ctx, 0, 58, 0, 110, gold ? goldLeaf(c) : silver(c));
  ctx.fill(new Path2D(ribbon));
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = c.brand950;
  const kind = fitLines(ctx, data.text.kind, (s) => sans(s, 700), 232, 26, 18, 1);
  ctx.fillText(kind.lines[0] ?? "", 832, 93);
  ctx.restore();

  // Photo in its frame.
  const frame = gold ? { x: 42, y: 204 } : { x: 42, y: 186 };
  roundedRect(ctx, frame.x, frame.y, 234, 290, 24);
  ctx.fillStyle = linear(ctx, frame.x, frame.y, frame.x + 234, frame.y + 290, gold ? goldLeaf(c) : silver(c));
  ctx.fill();
  if (gold) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = fade(c.gold800, 0.6);
    ctx.stroke();
    roundedRect(ctx, 48, 210, 222, 278, 19);
    ctx.fillStyle = c.gold50;
    ctx.fill();
  }
  const box = gold ? { x: 52, y: 214, w: 214, h: 270, r: 16 } : { x: 48, y: 192, w: 222, h: 278, r: 19 };
  ctx.save();
  roundedRect(ctx, box.x, box.y, box.w, box.h, box.r);
  ctx.fillStyle = gold ? c.gold50 : c.brand50;
  ctx.fill();
  ctx.clip();
  // An image with no size of its own (an SVG without width/height) would draw nothing.
  if (photo?.naturalWidth) drawCover(ctx, photo, box.x, box.y, box.w, box.h);
  else {
    // A plain silhouette, so a card without a photo still reads as a card.
    ctx.fillStyle = gold ? c.gold200 : c.ink200;
    ctx.beginPath();
    ctx.arc(box.x + box.w / 2, box.y + 105, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(box.x + box.w / 2, box.y + box.h + 20, 96, 104, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();

  // Name block, then the member ID under it.
  const ink = gold ? c.brand950 : c.white;
  const soft = gold ? c.gold800 : c.brand200;
  const x = 306;
  const right = 770;
  const maxWidth = right - x;
  let y = gold ? 258 : 248;
  ctx.fillStyle = ink;
  ctx.font = display(34);
  // One line if it fits at a readable size, otherwise two smaller ones.
  const name =
    ctx.measureText(data.name).width <= maxWidth
      ? fitLines(ctx, data.name, (s) => display(s), maxWidth, 44, 34, 1)
      : fitLines(ctx, data.name, (s) => display(s), maxWidth, 34, 26, 2);
  name.lines.forEach((line, i) => ctx.fillText(line, x, y + i * Math.round(name.size * 1.22)));
  y += (name.lines.length - 1) * Math.round(name.size * 1.22);
  if (data.otherName) {
    y += 38;
    ctx.fillStyle = soft;
    const other = fitLines(ctx, data.otherName, (s) => sans(s, 500), maxWidth, 24, 18, 1);
    ctx.fillText(other.lines[0] ?? "", x, y);
  }
  if (data.designation) {
    y += 36;
    ctx.fillStyle = gold ? c.gold800 : c.brand100;
    const role = fitLines(ctx, data.designation, (s) => sans(s, 700), maxWidth, 26, 20, 1);
    ctx.fillText(role.lines[0] ?? "", x, y);
  }
  const idY = Math.max(y + 46, gold ? 352 : 308);
  ctx.font = sans(24);
  ctx.fillStyle = soft;
  ctx.fillText(data.text.memberId, x, idY);
  ctx.fillStyle = ink;
  const code = fitLines(ctx, data.memberCode, (s) => `700 ${s}px ui-monospace, "SF Mono", Menlo, monospace`, maxWidth, 34, 26, 1);
  ctx.fillText(code.lines[0] ?? "", x, idY + 40);

  // Fields in a row, shrunk together until the row fits beside the QR.
  const fields = [
    data.district ? { label: data.text.district, value: data.district } : null,
    { label: data.text.validUntil, value: data.validUntil ?? data.text.lifetimeValid },
    data.bloodGroup ? { label: data.text.blood, value: data.bloodGroup } : null,
  ].filter((f): f is { label: string; value: string } => f !== null);
  const gap = 36;
  let valueSize = 31;
  const widths = (size: number) =>
    fields.map((f) => {
      ctx.font = sans(Math.round(size * 0.77));
      const label = ctx.measureText(f.label).width;
      ctx.font = sans(size, 600);
      return Math.max(label, ctx.measureText(f.value).width);
    });
  while (valueSize > 20 && widths(valueSize).reduce((sum, w) => sum + w, 0) + gap * (fields.length - 1) > maxWidth) valueSize--;
  const fieldsY = Math.min(Math.max(idY + 106, gold ? 446 : 428), gold ? 494 : 500);
  let fx = x;
  widths(valueSize).forEach((width, i) => {
    ctx.font = sans(Math.round(valueSize * 0.77));
    ctx.fillStyle = soft;
    ctx.fillText(fields[i].label, fx, fieldsY);
    ctx.font = sans(valueSize, 600);
    ctx.fillStyle = ink;
    ctx.fillText(fields[i].value, fx, fieldsY + Math.round(valueSize * 1.3));
    fx += width + gap;
  });

  // The QR, to check the card in one scan, with a word on what it does.
  const tile = gold ? { x: 792, y: 214, size: 180, r: 20 } : { x: 792, y: 192, size: 182, r: 22 };
  roundedRect(ctx, tile.x, tile.y, tile.size, tile.size, tile.r);
  ctx.fillStyle = gold ? c.gold50 : c.white;
  ctx.fill();
  if (gold) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.gold700;
    ctx.stroke();
  }
  if (data.verifyUrl) {
    // A quiet zone of about three modules inside the tile.
    drawQr(ctx, data.verifyUrl, tile.x + 16, tile.y + 16, tile.size - 32, c.brand950);
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = gold ? c.brand950 : c.brand100;
    const scan = fitLines(ctx, data.text.scan, (s) => sans(s, gold ? 600 : 400), 200, 22, 16, 2);
    scan.lines.forEach((line, i) => ctx.fillText(line, tile.x + tile.size / 2, tile.y + tile.size + 38 + i * Math.round(scan.size * 1.3)));
    ctx.restore();
  } else drawRosette(ctx, tile.x + tile.size / 2, tile.y + tile.size / 2, tile.size - 24, gold ? c.gold700 : c.brand700, 0.5);

  drawFoot(ctx, c, gold, siteHost(data), data.text.tagline, sans);

  if (data.stamp) {
    // A band of tape, not faint lettering: red at 30% vanished into the navy card.
    ctx.save();
    ctx.translate(W / 2, H / 2 + 40);
    ctx.rotate(-0.16);
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = c.danger;
    ctx.fillRect(-W, -58, W * 2, 116);
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.fillStyle = c.white;
    const stamp = fitLines(ctx, data.stamp, (s) => display(s), W - 160, 72, 40, 1);
    ctx.fillText(stamp.lines[0] ?? "", 0, stamp.size * 0.34);
    ctx.restore();
  }
  return el;
}

function drawBack(data: CardData, theme: CardTheme, logo: HTMLImageElement | null): HTMLCanvasElement {
  const { el, ctx } = canvas();
  const c = theme.colors;
  const gold = data.lifetime;
  const display = (size: number, weight = 700) => `${weight} ${size}px ${theme.display}`;
  const sans = (size: number, weight = 400) => `${weight} ${size}px ${theme.sans}`;

  drawGround(ctx, c, gold);

  // A large QR, easier to scan than the one on the front.
  const tile = { x: 56, y: 78, size: 400 };
  roundedRect(ctx, tile.x, tile.y, tile.size, tile.size, 28);
  ctx.fillStyle = gold ? c.gold50 : c.white;
  ctx.fill();
  if (gold) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.gold700;
    ctx.stroke();
  }
  if (data.verifyUrl) drawQr(ctx, data.verifyUrl, tile.x + 30, tile.y + 30, tile.size - 60, c.brand950);
  else drawRosette(ctx, tile.x + tile.size / 2, tile.y + tile.size / 2, tile.size - 40, gold ? c.gold700 : c.brand700, 0.5);

  const x = tile.x + tile.size + 48;
  const maxWidth = W - x - 56;
  drawLogo(ctx, logo, x + 44, 124, 44, linear(ctx, 0, 74, 0, 174, gold ? goldLeaf(c) : silver(c)));

  ctx.fillStyle = gold ? c.brand950 : c.white;
  const org = fitLines(ctx, data.text.org, (s) => display(s), maxWidth, 34, 24, 2);
  let y = 236;
  org.lines.forEach((line, i) => ctx.fillText(line, x, y + i * Math.round(org.size * 1.3)));
  y += (org.lines.length - 1) * Math.round(org.size * 1.3);

  y += 50;
  ctx.font = sans(26, 700);
  ctx.fillStyle = gold ? c.brand950 : c.white;
  ctx.fillText(fitLines(ctx, data.text.scan, (s) => sans(s, 700), maxWidth, 26, 18, 1).lines[0] ?? "", x, y);
  y += 36;
  ctx.fillStyle = gold ? c.gold800 : c.brand200;
  const host = fitLines(ctx, siteHost(data), (s) => sans(s, 600), maxWidth, 22, 16, 1);
  ctx.fillText(host.lines[0] ?? "", x, y);

  ctx.fillStyle = gold ? c.brand950 : c.brand100;
  const note = fitLines(ctx, data.text.backNote, (s) => sans(s), maxWidth, 21, 16, 4);
  y += 52;
  for (const line of note.lines) {
    ctx.fillText(line, x, y);
    y += Math.round(note.size * 1.55);
  }

  drawFoot(ctx, c, gold, siteHost(data), data.text.tagline, sans);
  return el;
}

/**
 * A family that hasn't loaded yet makes canvas fall back silently to a
 * system font, and the first drawing would be set in it.
 */
export async function loadDrawingFonts(theme: CardTheme, locale: "bn" | "en") {
  const sample = locale === "bn" ? "সদস্য পরিচয়পত্র Aa" : "Member card সদস্য";
  await Promise.all([
    document.fonts.load(`700 40px ${theme.display}`, sample),
    document.fonts.load(`400 24px ${theme.sans}`, sample),
    document.fonts.load(`700 24px ${theme.sans}`, sample),
  ]).catch(() => undefined);
  await document.fonts.ready;
}

/** Waits for the card's fonts (Bengali included), then draws both sides. */
export async function drawIdCard(data: CardData, theme: CardTheme): Promise<DrawnCard> {
  await loadDrawingFonts(theme, data.locale);

  const [photo, logo] = await Promise.all([
    data.photoUrl ? loadImage(data.photoUrl, true) : Promise.resolve(null),
    loadImage(data.logoUrl, false),
  ]);

  const absolute = { ...data, verifyUrl: data.verifyUrl ? new URL(data.verifyUrl, window.location.origin).href : null };
  return { front: drawFront(absolute, theme, photo, logo), back: drawBack(absolute, theme, logo) };
}

export function canvasBlob(el: HTMLCanvasElement, type = "image/png"): Promise<Blob> {
  return new Promise((resolve, reject) =>
    el.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Export failed."))), type)
  );
}

/** Both sides stacked on one image, for sharing or a phone's gallery. */
export async function cardPng(card: DrawnCard, background: string): Promise<Blob> {
  const gap = 40;
  const el = document.createElement("canvas");
  el.width = W;
  el.height = H * 2 + gap;
  const ctx = el.getContext("2d")!;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, el.width, el.height);
  ctx.drawImage(card.front, 0, 0);
  ctx.drawImage(card.back, 0, H + gap);
  return canvasBlob(el);
}

/** A two-page PDF at the real card size: front, then back. */
export async function cardPdf(card: DrawnCard): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const pt = (mm: number) => (mm / 25.4) * 72;
  for (const side of [card.front, card.back]) {
    const image = await pdf.embedPng(await (await canvasBlob(side)).arrayBuffer());
    const page = pdf.addPage([pt(CARD_MM.width), pt(CARD_MM.height)]);
    page.drawImage(image, { x: 0, y: 0, width: pt(CARD_MM.width), height: pt(CARD_MM.height) });
  }
  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
