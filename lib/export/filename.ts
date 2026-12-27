import { todayISO } from "../utils";
import type { ExportFormat, ExportQuery } from "./types";

const MAX_LENGTH = 100;
// Characters Windows, macOS or Linux refuse in file names, plus control characters.
const ILLEGAL = /[\\/:*?"<>|\u0000-\u001f]/;
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

/** A name describing the export, used until the user types their own. */
export function suggestBasename({ from, to }: Pick<ExportQuery, "from" | "to">): string {
  if (from && to) return `expenses_${from}_to_${to}`;
  if (from) return `expenses_from_${from}`;
  if (to) return `expenses_until_${to}`;
  return `expenses_${todayISO()}`;
}

/** Drops an extension the user typed themselves, so we never save "report.pdf.pdf". */
export function normalizeBasename(input: string, format: ExportFormat): string {
  const name = input.trim();
  const ext = `.${format}`;
  return name.toLowerCase().endsWith(ext) ? name.slice(0, -ext.length).trim() : name;
}

export function validateBasename(input: string, format: ExportFormat): string | null {
  const name = normalizeBasename(input, format);
  if (!name) return "Enter a file name.";
  if (name.length > MAX_LENGTH) return `Keep the name under ${MAX_LENGTH} characters.`;
  if (ILLEGAL.test(name)) return 'A file name can\'t contain \\ / : * ? " < > |';
  if (/^\.|\.$/.test(name)) return "A file name can't start or end with a dot.";
  if (RESERVED.test(name)) return "That name is reserved by Windows. Choose another.";
  return null;
}

export function toFilename(input: string, format: ExportFormat): string {
  return `${normalizeBasename(input, format)}.${format}`;
}
