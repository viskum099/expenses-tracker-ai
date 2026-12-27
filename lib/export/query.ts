import { CATEGORIES, type Expense } from "../types";
import type { ExportDataset, ExportQuery, ExportSort, ExportSummary } from "./types";

const byNewest = (a: Expense, b: Expense) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

const COMPARATORS: Record<ExportSort, (a: Expense, b: Expense) => number> = {
  "date-desc": byNewest,
  "date-asc": (a, b) => byNewest(b, a),
  "amount-desc": (a, b) => b.amount - a.amount || byNewest(a, b),
  "amount-asc": (a, b) => a.amount - b.amount || byNewest(a, b),
};

export const SORT_LABELS: Record<ExportSort, string> = {
  "date-desc": "Newest first",
  "date-asc": "Oldest first",
  "amount-desc": "Highest amount",
  "amount-asc": "Lowest amount",
};

export function isRangeInvalid({ from, to }: Pick<ExportQuery, "from" | "to">): boolean {
  return Boolean(from && to && from > to);
}

/** Matches on everything except category, so the UI can show a count per category. */
export function matchIgnoringCategory(expenses: Expense[], { from, to, search }: ExportQuery): Expense[] {
  const q = search.trim().toLowerCase();
  return expenses.filter(
    (e) =>
      (!from || e.date >= from) &&
      (!to || e.date <= to) &&
      (!q || e.description.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)),
  );
}

export function selectRecords(expenses: Expense[], query: ExportQuery): Expense[] {
  const wanted = new Set(query.categories);
  return matchIgnoringCategory(expenses, query)
    .filter((e) => wanted.has(e.category))
    .sort(COMPARATORS[query.sort]);
}

/** Adds in whole cents so long lists don't pick up floating point drift. */
function sum(records: Expense[]): number {
  return records.reduce((cents, e) => cents + Math.round(e.amount * 100), 0) / 100;
}

export function summarize(records: Expense[]): ExportSummary {
  const total = sum(records);
  const dates = records.map((e) => e.date).sort();
  return {
    count: records.length,
    total,
    average: records.length ? Math.round((total / records.length) * 100) / 100 : 0,
    firstDate: dates[0] ?? null,
    lastDate: dates[dates.length - 1] ?? null,
    byCategory: CATEGORIES.map((category) => {
      const matching = records.filter((e) => e.category === category);
      return { category, count: matching.length, total: sum(matching) };
    })
      .filter((c) => c.count > 0)
      .sort((a, b) => b.total - a.total),
  };
}

export function buildDataset(expenses: Expense[], query: ExportQuery): ExportDataset {
  const records = selectRecords(expenses, query);
  return { records, query, summary: summarize(records), generatedAt: new Date() };
}
