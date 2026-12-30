/** RFC 4180 quoting. */
export function quote(text: string) {
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * A cell from text someone typed. A leading = + - @ would run as a formula
 * when the file is opened in a spreadsheet, so it is neutralised first.
 */
export function cell(value: string | number | null | undefined) {
  const text = value == null ? "" : String(value);
  return quote(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text);
}

/** Digits kept as text, so Excel doesn't drop a phone's leading 0. Validated digits only. */
export function digitsCell(value: string | null | undefined) {
  return value ? quote(`="${value}"`) : "";
}

/** The byte order mark is what makes Excel read Bengali as UTF-8. */
export function csvResponse(lines: string[], fileName: string) {
  return new Response(`\uFEFF${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
