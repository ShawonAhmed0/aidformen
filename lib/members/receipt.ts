/**
 * Draws a payment receipt in the browser, for the same reason as the ID card
 * (id-card.ts): canvas text is shaped by the browser, so Bengali comes out
 * right, and the preview, image and PDF are the same pixels.
 *
 * A narrow slip on purpose. Shown at a phone's full width its smallest text is
 * still about 12px.
 */

import {
  canvasBlob,
  drawCover,
  fitLines,
  loadDrawingFonts,
  loadImage,
  roundedRect,
  type CardTheme,
} from "./id-card";

const W = 900;
const PAD = 48;
/** Where the values start. */
const VALUE_X = 330;

export type ReceiptRow = { label: string; value: string; mono?: boolean };

export type ReceiptData = {
  locale: "bn" | "en";
  logoUrl: string;
  org: string;
  orgOther: string;
  title: string;
  status: { tone: "warning" | "success" | "danger"; text: string };
  rows: ReceiptRow[];
  total: { label: string; value: string; note: string | null };
  footnote: string;
  site: string;
};

export async function drawReceipt(data: ReceiptData, theme: CardTheme): Promise<HTMLCanvasElement> {
  await loadDrawingFonts(theme, data.locale);
  const logo = await loadImage(data.logoUrl, false);

  // Drawn on a sheet longer than any receipt, then cut to what was used.
  const sheet = document.createElement("canvas");
  sheet.width = W;
  sheet.height = 2600;
  const ctx = sheet.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");

  const c = theme.colors;
  const display = (size: number) => `700 ${size}px ${theme.display}`;
  const sans = (weight: number) => (size: number) => `${weight} ${size}px ${theme.sans}`;
  const mono = (size: number) => `700 ${size}px ui-monospace, "SF Mono", Menlo, monospace`;

  ctx.fillStyle = c.white;
  ctx.fillRect(0, 0, W, sheet.height);

  const dashes = (y: number) => {
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.ink200;
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(W - PAD, y);
    ctx.stroke();
    ctx.restore();
  };

  // Letterhead.
  ctx.fillStyle = c.brand900;
  ctx.fillRect(0, 0, W, 150);
  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(PAD + 50, 75, 50, 0, Math.PI * 2);
    ctx.fillStyle = c.white;
    ctx.fill();
    ctx.clip();
    drawCover(ctx, logo, PAD, 25, 100, 100);
    ctx.restore();
  }
  const orgX = PAD + 124;
  ctx.fillStyle = c.white;
  ctx.fillText(fitLines(ctx, data.org, display, W - orgX - PAD, 44, 30, 1).lines[0] ?? "", orgX, 72);
  ctx.fillStyle = c.brand100;
  ctx.fillText(fitLines(ctx, data.orgOther, sans(500), W - orgX - PAD, 30, 24, 1).lines[0] ?? "", orgX, 114);

  // Title, and where the payment stands.
  ctx.font = sans(700)(30);
  const pill = ctx.measureText(data.status.text).width + 48;
  roundedRect(ctx, W - PAD - pill, 190, pill, 60, 30);
  ctx.fillStyle = c[`${data.status.tone}Soft`];
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = c[data.status.tone];
  ctx.stroke();
  ctx.fillStyle = c[data.status.tone];
  ctx.fillText(data.status.text, W - PAD - pill + 24, 231);
  ctx.fillStyle = c.brand900;
  ctx.fillText(fitLines(ctx, data.title, display, W - PAD * 2 - pill - 24, 50, 34, 1).lines[0] ?? "", PAD, 236);

  let y = 286;
  dashes(y);
  y += 58;

  for (const row of data.rows) {
    ctx.font = sans(500)(32);
    ctx.fillStyle = c.ink600;
    ctx.fillText(row.label, PAD, y);
    ctx.fillStyle = c.ink900;
    const value = fitLines(ctx, row.value, row.mono ? mono : sans(700), W - PAD - VALUE_X, 34, row.mono ? 20 : 30, row.mono ? 1 : 3);
    value.lines.forEach((line, i) => ctx.fillText(line, VALUE_X, y + i * 48));
    y += 66 + (value.lines.length - 1) * 48;
  }

  // Total.
  y -= 16;
  roundedRect(ctx, PAD, y, W - PAD * 2, 140, 20);
  ctx.fillStyle = c.brand50;
  ctx.fill();
  ctx.fillStyle = c.brand900;
  ctx.font = sans(700)(36);
  ctx.fillText(data.total.label, PAD + 32, y + (data.total.note ? 66 : 84));
  if (data.total.note) {
    ctx.font = sans(500)(30);
    ctx.fillStyle = c.brand800;
    ctx.fillText(data.total.note, PAD + 32, y + 108);
  }
  ctx.textAlign = "right";
  ctx.fillStyle = c.brand900;
  ctx.fillText(fitLines(ctx, data.total.value, display, 420, 72, 40, 1).lines[0] ?? "", W - PAD - 32, y + 94);
  ctx.textAlign = "left";
  y += 140 + 58;

  ctx.fillStyle = c.ink600;
  const note = fitLines(ctx, data.footnote, sans(400), W - PAD * 2, 31, 31, 6);
  for (const line of note.lines) {
    ctx.fillText(line, PAD, y);
    y += 48;
  }
  y += 14;
  ctx.fillStyle = c.brand800;
  ctx.font = sans(700)(30);
  ctx.fillText(data.site, PAD, y);
  y += 44;
  ctx.fillStyle = c.brand700;
  ctx.fillRect(0, y, W, 14);

  const cut = document.createElement("canvas");
  cut.width = W;
  cut.height = y + 14;
  cut.getContext("2d")!.drawImage(sheet, 0, 0);
  return cut;
}

/** One page the shape of the slip, 100 mm wide. */
export async function receiptPdf(receipt: HTMLCanvasElement): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const width = (100 / 25.4) * 72;
  const height = (width * receipt.height) / receipt.width;
  const image = await pdf.embedPng(await (await canvasBlob(receipt)).arrayBuffer());
  pdf.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
  return new Blob([(await pdf.save()) as BlobPart], { type: "application/pdf" });
}
