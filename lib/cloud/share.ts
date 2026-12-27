import { CATEGORIES } from "../types";
import type { ColumnKind, Report } from "./types";

/**
 * Share links work without a server: the report itself is compressed into the part of the URL
 * after "#", which browsers never send over the network. The cost is that a link can't be
 * recalled, and its expiry is only honoured by the page that displays it.
 */
export interface SharedReport {
  report: Report;
  createdAt: string;
  expiresAt: string | null;
}

const MAX_BYTES = 5_000_000;
const KINDS: ColumnKind[] = ["text", "money", "count", "percent"];

async function pipe(bytes: Uint8Array, transform: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(transform as ReadableWritablePair<Uint8Array, BufferSource>).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    // A tiny hostile link could otherwise unpack into gigabytes.
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error("Shared report is too large");
    }
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks as BlobPart[]).arrayBuffer());
}

export async function encodeShare(shared: SharedReport): Promise<string> {
  const packed = await pipe(new TextEncoder().encode(JSON.stringify(shared)), new CompressionStream("deflate-raw"));
  let binary = "";
  for (const byte of packed) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Links come from other people, so nothing about their shape is trusted. */
function isSharedReport(x: any): x is SharedReport {
  const r = x?.report;
  const isDate = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v));
  return (
    isDate(x?.createdAt) &&
    (x.expiresAt === null || isDate(x.expiresAt)) &&
    typeof r?.title === "string" &&
    typeof r.period === "string" &&
    Number.isFinite(r.count) &&
    Number.isFinite(r.total) &&
    Array.isArray(r.columns) &&
    r.columns.every((c: any) => typeof c?.label === "string" && KINDS.includes(c.kind)) &&
    Array.isArray(r.rows) &&
    r.rows.every(
      (row: any) =>
        Array.isArray(row?.cells) &&
        row.cells.length === r.columns.length &&
        row.cells.every((v: unknown) => typeof v === "string" || Number.isFinite(v)),
    ) &&
    Array.isArray(r.categories) &&
    r.categories.every((c: any) => CATEGORIES.includes(c?.category) && Number.isFinite(c.total))
  );
}

/** Returns null for anything that isn't a complete, valid report. */
export async function decodeShare(token: string): Promise<SharedReport | null> {
  try {
    const binary = atob(token.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = await pipe(Uint8Array.from(binary, (c) => c.charCodeAt(0)), new DecompressionStream("deflate-raw"));
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return isSharedReport(value) ? value : null;
  } catch {
    return null;
  }
}
