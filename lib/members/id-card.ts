/**
 * Draws the membership ID card in the browser.
 *
 * Canvas text goes through the browser's own shaping, which is the only
 * reliable way to set Bengali here: server PDF libraries break its conjuncts
 * (see the Reports page note in CLAUDE.md). The card is drawn once at print
 * resolution and every output — preview, PNG, PDF, print — uses those pixels,
 * so they can't drift apart.
 *
 * Layout is our own until the foundation's template arrives; everything about
 * it lives in drawFront / drawBack.
 */

import QRCode from "qrcode";

/** ISO/IEC 7810 ID-1 (bank card), 85.6 × 54 mm, at 300 dpi. */
export const CARD_MM = { width: 85.6, height: 54 } as const;
const W = 1012;
const H = 638;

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
  /** Absolute, or a path resolved against the page's own host. */
  verifyUrl: string;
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
  };
};

/** Token colours and font stacks, read from the page so the card follows the design system. */
export type CardTheme = {
  colors: Record<
    "brand950" | "brand900" | "brand800" | "brand700" | "brand100" | "brand50" | "ochre500" | "ochre400" | "ink900" | "ink600" | "ink500" | "ink200" | "white" | "warning" | "warningSoft" | "success" | "successSoft" | "danger" | "dangerSoft",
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

function drawFront(
  data: CardData,
  theme: CardTheme,
  photo: HTMLImageElement | null,
  logo: HTMLImageElement | null
): HTMLCanvasElement {
  const { el, ctx } = canvas();
  const c = theme.colors;
  const accent = data.lifetime ? c.ochre500 : c.brand700;
  const band = data.lifetime ? c.brand950 : c.brand900;
  const display = (size: number, weight = 700) => `${weight} ${size}px ${theme.display}`;
  const sans = (size: number, weight = 400) => `${weight} ${size}px ${theme.sans}`;

  ctx.fillStyle = c.white;
  ctx.fillRect(0, 0, W, H);

  // Header band.
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, 150);
  if (data.lifetime) {
    ctx.fillStyle = c.ochre400;
    ctx.fillRect(0, 150, W, 8);
  }

  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(95, 75, 52, 0, Math.PI * 2);
    ctx.fillStyle = c.white;
    ctx.fill();
    ctx.clip();
    drawCover(ctx, logo, 43, 23, 104, 104);
    ctx.restore();
  }

  ctx.fillStyle = c.white;
  const org = fitLines(ctx, data.text.org, (s) => display(s), 520, 40, 28, 1);
  ctx.fillText(org.lines[0] ?? "", 168, 70);
  ctx.font = sans(24, 500);
  ctx.fillStyle = c.brand100;
  ctx.fillText(data.text.orgOther, 168, 110);

  // Card kind, top right.
  ctx.font = sans(24, 700);
  const kindWidth = ctx.measureText(data.text.kind).width + 44;
  roundedRect(ctx, W - 40 - kindWidth, 52, kindWidth, 48, 24);
  ctx.fillStyle = data.lifetime ? c.ochre400 : c.white;
  ctx.fill();
  ctx.fillStyle = data.lifetime ? c.brand950 : c.brand900;
  ctx.fillText(data.text.kind, W - 40 - kindWidth + 22, 85);

  // Photo.
  const px = 48;
  const py = 196;
  const pw = 212;
  const ph = 264;
  ctx.save();
  roundedRect(ctx, px, py, pw, ph, 18);
  ctx.fillStyle = c.brand50;
  ctx.fill();
  ctx.clip();
  if (photo) drawCover(ctx, photo, px, py, pw, ph);
  else {
    // A plain silhouette, so a card without a photo still reads as a card.
    ctx.fillStyle = c.ink200;
    ctx.beginPath();
    ctx.arc(px + pw / 2, py + 105, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(px + pw / 2, py + ph + 20, 96, 104, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();
  roundedRect(ctx, px, py, pw, ph, 18);
  ctx.lineWidth = data.lifetime ? 6 : 3;
  ctx.strokeStyle = data.lifetime ? c.ochre400 : c.ink200;
  ctx.stroke();

  // Name block.
  const x = 300;
  const maxWidth = W - x - 44;
  let y = 236;
  ctx.fillStyle = c.ink900;
  const name = fitLines(ctx, data.name, (s) => display(s), maxWidth, 46, 30, 2);
  for (const line of name.lines) {
    ctx.fillText(line, x, y);
    y += Math.round(name.size * 1.3);
  }
  if (data.otherName) {
    ctx.fillStyle = c.ink600;
    const other = fitLines(ctx, data.otherName, (s) => sans(s, 500), maxWidth, 26, 20, 1);
    ctx.fillText(other.lines[0] ?? "", x, y - 4);
    y += 36;
  }
  if (data.designation) {
    ctx.fillStyle = c.brand800;
    const role = fitLines(ctx, data.designation, (s) => sans(s, 700), maxWidth, 26, 20, 1);
    ctx.fillText(role.lines[0] ?? "", x, y);
  }

  // Fields.
  const field = (label: string, value: string, fx: number, fy: number, width: number, mono = false) => {
    ctx.font = sans(20, 500);
    ctx.fillStyle = c.ink500;
    ctx.fillText(label, fx, fy);
    ctx.fillStyle = c.ink900;
    // Shrunk to its column: "20 December 2027" ran to the card's edge.
    const fitted = mono
      ? fitLines(ctx, value, (s) => `700 ${s}px ui-monospace, "SF Mono", Menlo, monospace`, width, 34, 26, 1)
      : fitLines(ctx, value, (s) => sans(s, 700), width, 28, 18, 1);
    ctx.fillText(fitted.lines[0] ?? "", fx, fy + (mono ? 42 : 38));
  };
  field(data.text.memberId, data.memberCode, x, 446, maxWidth, true);
  const columns = [
    data.district ? { label: data.text.district, value: data.district } : null,
    data.bloodGroup ? { label: data.text.blood, value: data.bloodGroup } : null,
    { label: data.text.validUntil, value: data.validUntil ?? data.text.lifetimeValid },
  ].filter((col): col is { label: string; value: string } => col !== null);
  const colWidth = maxWidth / 3;
  columns.forEach((col, i) => field(col.label, col.value, x + i * colWidth, 538, colWidth - 14));

  // Footer stripe.
  ctx.fillStyle = accent;
  ctx.fillRect(0, H - 18, W, 18);

  if (data.lifetime) {
    ctx.lineWidth = 10;
    ctx.strokeStyle = c.ochre400;
    ctx.strokeRect(5, 5, W - 10, H - 10);
  }

  if (data.stamp) {
    ctx.save();
    ctx.translate(W / 2, H / 2 + 70);
    ctx.rotate(-0.2);
    ctx.textAlign = "center";
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = c.danger;
    const stamp = fitLines(ctx, data.stamp, (s) => display(s), W - 120, 110, 50, 1);
    ctx.fillText(stamp.lines[0] ?? "", 0, stamp.size * 0.3);
    ctx.restore();
  }
  return el;
}

function drawBack(data: CardData, theme: CardTheme, logo: HTMLImageElement | null): HTMLCanvasElement {
  const { el, ctx } = canvas();
  const c = theme.colors;
  const display = (size: number, weight = 700) => `${weight} ${size}px ${theme.display}`;
  const sans = (size: number, weight = 400) => `${weight} ${size}px ${theme.sans}`;

  ctx.fillStyle = c.brand50;
  ctx.fillRect(0, 0, W, H);

  // QR on a white tile, drawn module by module so it stays razor sharp.
  const qr = QRCode.create(data.verifyUrl, { errorCorrectionLevel: "M" });
  const modules = qr.modules.size;
  const quiet = 4;
  const tile = 380;
  const unit = Math.floor(tile / (modules + quiet * 2));
  const size = unit * (modules + quiet * 2);
  const qx = 56;
  const qy = Math.round((H - 18 - size) / 2);
  roundedRect(ctx, qx - 6, qy - 6, size + 12, size + 12, 20);
  ctx.fillStyle = c.white;
  ctx.fill();
  ctx.fillStyle = c.brand950;
  for (let row = 0; row < modules; row++) {
    for (let col = 0; col < modules; col++) {
      if (qr.modules.get(row, col)) {
        ctx.fillRect(qx + (col + quiet) * unit, qy + (row + quiet) * unit, unit, unit);
      }
    }
  }

  const x = qx + size + 48;
  const maxWidth = W - x - 48;
  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + 36, 92, 36, 0, Math.PI * 2);
    ctx.clip();
    drawCover(ctx, logo, x, 56, 72, 72);
    ctx.restore();
  }
  ctx.fillStyle = c.brand900;
  const org = fitLines(ctx, data.text.org, (s) => display(s), maxWidth, 34, 24, 2);
  let y = 180;
  for (const line of org.lines) {
    ctx.fillText(line, x, y);
    y += Math.round(org.size * 1.3);
  }

  ctx.fillStyle = c.ink900;
  ctx.font = sans(26, 700);
  ctx.fillText(data.text.scan, x, y + 20);
  ctx.fillStyle = c.brand800;
  const host = new URL(data.verifyUrl).host;
  const pathText = fitLines(ctx, host, (s) => sans(s, 500), maxWidth, 22, 16, 1);
  ctx.fillText(pathText.lines[0] ?? "", x, y + 56);

  ctx.fillStyle = c.ink600;
  const note = fitLines(ctx, data.text.backNote, (s) => sans(s, 400), maxWidth, 22, 17, 5);
  let ny = y + 120;
  for (const line of note.lines) {
    ctx.fillText(line, x, ny);
    ny += Math.round(note.size * 1.6);
  }

  ctx.fillStyle = data.lifetime ? c.ochre500 : c.brand700;
  ctx.fillRect(0, H - 18, W, 18);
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

  const absolute = { ...data, verifyUrl: new URL(data.verifyUrl, window.location.origin).href };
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
