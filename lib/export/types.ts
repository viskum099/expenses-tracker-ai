import type { Category, Expense } from "../types";

export type ExportFormat = "csv" | "json" | "pdf";
export type ExportSort = "date-desc" | "date-asc" | "amount-desc" | "amount-asc";

/** Which records to export, and in what order. Empty dates mean "open ended". */
export interface ExportQuery {
  from: string;
  to: string;
  categories: Category[];
  search: string;
  sort: ExportSort;
}

export interface CategoryTotal {
  category: Category;
  count: number;
  total: number;
}

export interface ExportSummary {
  count: number;
  total: number;
  average: number;
  /** Dates of the earliest and latest matching records, or null when there are none. */
  firstDate: string | null;
  lastDate: string | null;
  byCategory: CategoryTotal[];
}

/** Everything a format needs to produce a file. */
export interface ExportDataset {
  records: Expense[];
  query: ExportQuery;
  summary: ExportSummary;
  generatedAt: Date;
}

export interface FormatDefinition {
  id: ExportFormat;
  label: string;
  description: string;
  serialize: (dataset: ExportDataset) => Promise<Blob>;
}
