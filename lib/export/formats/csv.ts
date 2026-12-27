import type { ExportDataset } from "../types";

/** Text starting with these is run as a formula by Excel and Sheets, so it gets a leading apostrophe. */
const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCSV({ records }: ExportDataset): string {
  const rows = [
    ["Date", "Category", "Description", "Amount"],
    ...records.map((e) => [e.date, cell(e.category), cell(e.description), e.amount.toFixed(2)]),
  ];
  return rows.map((r) => r.join(",")).join("\r\n") + "\r\n";
}

export async function serializeCSV(dataset: ExportDataset): Promise<Blob> {
  // The byte order mark makes Excel read the file as UTF-8.
  return new Blob(["\uFEFF" + toCSV(dataset)], { type: "text/csv;charset=utf-8" });
}
