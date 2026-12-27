import { CATEGORIES, type Expense } from "../types";
import { toISO } from "../utils";
import type { ColumnKind, PeriodId, Report, ReportColumn, ReportRow, TemplateId } from "./types";

export const PERIOD_LABELS: Record<PeriodId, string> = {
  all: "All time",
  "this-month": "This month",
  "last-month": "Last month",
  "this-year": "This year",
  "last-year": "Last year",
};

const monthName = (d: Date) => d.toLocaleDateString("en-US", { month: "long", year: "numeric" });

export function resolvePeriod(id: PeriodId, now = new Date()): { label: string; from: string; to: string } {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (id) {
    case "all": return { label: "All time", from: "", to: "9999-12-31" };
    case "this-month": return { label: monthName(now), from: toISO(new Date(y, m, 1)), to: toISO(new Date(y, m + 1, 0)) };
    case "last-month": return { label: monthName(new Date(y, m - 1, 1)), from: toISO(new Date(y, m - 1, 1)), to: toISO(new Date(y, m, 0)) };
    case "this-year": return { label: String(y), from: `${y}-01-01`, to: `${y}-12-31` };
    case "last-year": return { label: String(y - 1), from: `${y - 1}-01-01`, to: `${y - 1}-12-31` };
  }
}

/** Adds in whole cents to avoid floating point drift. */
const sum = (list: Expense[]) => list.reduce((cents, e) => cents + Math.round(e.amount * 100), 0) / 100;
const share = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);
const col = (label: string, kind: ColumnKind = "text"): ReportColumn => ({ label, kind });

function byCategory(list: Expense[]) {
  return CATEGORIES.map((category) => {
    const items = list.filter((e) => e.category === category);
    return { category, items, total: sum(items) };
  })
    .filter((c) => c.items.length > 0)
    .sort((a, b) => b.total - a.total);
}

interface Template {
  name: string;
  purpose: string;
  defaultPeriod: PeriodId;
  build: (oldestFirst: Expense[]) => { columns: ReportColumn[]; rows: ReportRow[] };
}

export const TEMPLATES: Record<TemplateId, Template> = {
  "tax-report": {
    name: "Tax Report",
    purpose: "Every expense grouped by category, with subtotals",
    defaultPeriod: "this-year",
    build: (list) => ({
      columns: [col("Category"), col("Date"), col("Description"), col("Amount", "money")],
      rows: [
        ...byCategory(list).flatMap(({ category, items, total }) => [
          ...items.map((e) => ({ cells: [category, e.date, e.description, e.amount] })),
          { cells: [`${category} subtotal`, "", "", total], strong: true },
        ]),
        { cells: ["Total", "", "", sum(list)], strong: true },
      ],
    }),
  },
  "monthly-summary": {
    name: "Monthly Summary",
    purpose: "Spending per month and how it changed",
    defaultPeriod: "this-year",
    build: (list) => {
      const months = [...new Set(list.map((e) => e.date.slice(0, 7)))];
      let previous: number | null = null;
      const rows: ReportRow[] = months.map((month) => {
        const items = list.filter((e) => e.date.startsWith(month));
        const total = sum(items);
        const change = previous === null ? "" : Math.round((total - previous) * 100) / 100;
        previous = total;
        const [y, m] = month.split("-").map(Number);
        return { cells: [monthName(new Date(y, m - 1, 1)), items.length, byCategory(items)[0].category, change, total] };
      });
      return {
        columns: [col("Month"), col("Expenses", "count"), col("Top category"), col("Change", "money"), col("Total", "money")],
        rows: [...rows, { cells: ["Total", list.length, "", "", sum(list)], strong: true }],
      };
    },
  },
  "category-analysis": {
    name: "Category Analysis",
    purpose: "Where the money goes: share, average and largest",
    defaultPeriod: "all",
    build: (list) => {
      const total = sum(list);
      return {
        columns: [col("Category"), col("Expenses", "count"), col("Average", "money"), col("Largest", "money"), col("Share", "percent"), col("Total", "money")],
        rows: [
          ...byCategory(list).map((c) => ({
            cells: [
              c.category,
              c.items.length,
              Math.round((c.total / c.items.length) * 100) / 100,
              c.items.reduce((max, e) => Math.max(max, e.amount), 0),
              share(c.total, total),
              c.total,
            ],
          })),
          { cells: ["Total", list.length, "", "", 100, total], strong: true },
        ],
      };
    },
  },
  "full-backup": {
    name: "Full Backup",
    purpose: "Every field of every expense, unformatted",
    defaultPeriod: "all",
    build: (list) => ({
      columns: [col("ID"), col("Date"), col("Category"), col("Description"), col("Amount", "money"), col("Created")],
      rows: list.map((e) => ({ cells: [e.id, e.date, e.category, e.description, e.amount, e.createdAt] })),
    }),
  },
};

export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];

/** Returns null when the period has no expenses. */
export function buildReport(expenses: Expense[], template: TemplateId, periodId: PeriodId, now = new Date()): Report | null {
  const { from, to, label } = resolvePeriod(periodId, now);
  const list = expenses.filter((e) => e.date >= from && e.date <= to).sort((a, b) => a.date.localeCompare(b.date));
  if (list.length === 0) return null;
  return {
    title: TEMPLATES[template].name,
    period: label,
    ...TEMPLATES[template].build(list),
    count: list.length,
    total: sum(list),
    categories: byCategory(list).map(({ category, total }) => ({ category, total })),
  };
}

export function reportFilename({ title, period }: Pick<Report, "title" | "period">): string {
  return `${title} ${period}`.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".csv";
}

/** Text starting with these is run as a formula by spreadsheets, so it gets a leading apostrophe. */
const FORMULA_START = /^[=+\-@\t\r]/;

export function toCSV({ columns, rows }: Pick<Report, "columns" | "rows">): string {
  const cell = (value: string | number, kind: ColumnKind) => {
    if (typeof value === "number") return kind === "money" ? value.toFixed(2) : String(value);
    const safe = FORMULA_START.test(value) ? `'${value}` : value;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return [columns.map((c) => c.label), ...rows.map((r) => r.cells.map((v, i) => cell(v, columns[i].kind)))]
    .map((r) => r.join(",") + "\r\n")
    .join("");
}

export function downloadReport(report: Report): void {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + toCSV(report)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = reportFilename(report);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
