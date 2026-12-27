import type { Expense, ExpenseFilters, ExpenseInput } from "./types";
import { CATEGORIES } from "./types";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const formatCurrency = (n: number) => currency.format(n);

export function todayISO(): string {
  const d = new Date();
  return toISO(d);
}

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parse YYYY-MM-DD as a local date (avoids UTC off-by-one). */
export function parseISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(s: string): string {
  return parseISO(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export type FormErrors = Partial<Record<keyof ExpenseInput, string>>;

export function validateExpense(input: { date: string; amount: string; category: string; description: string }): FormErrors {
  const errors: FormErrors = {};
  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) errors.date = "Please choose a valid date.";
  else if (parseISO(input.date) > new Date()) errors.date = "Date cannot be in the future.";
  const amt = Number(input.amount);
  if (input.amount.trim() === "" || Number.isNaN(amt)) errors.amount = "Enter an amount.";
  else if (amt <= 0) errors.amount = "Amount must be greater than 0.";
  else if (amt > 1_000_000) errors.amount = "Amount seems too large.";
  else if (!/^\d+(\.\d{1,2})?$/.test(input.amount.trim())) errors.amount = "Use at most 2 decimal places.";
  if (!(CATEGORIES as readonly string[]).includes(input.category)) errors.category = "Select a category.";
  const desc = input.description.trim();
  if (!desc) errors.description = "Add a short description.";
  else if (desc.length > 120) errors.description = "Keep it under 120 characters.";
  return errors;
}

export function filterExpenses(expenses: Expense[], f: ExpenseFilters): Expense[] {
  const q = f.search.trim().toLowerCase();
  return expenses.filter((e) => {
    if (f.category !== "All" && e.category !== f.category) return false;
    if (f.from && e.date < f.from) return false;
    if (f.to && e.date > f.to) return false;
    if (q && !e.description.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function sortByDateDesc(expenses: Expense[]): Expense[] {
  return [...expenses].sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
}

export function exportToCSV(expenses: Expense[], filename = "expenses.csv") {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = [
    ["Date", "Category", "Amount", "Description"].join(","),
    ...sortByDateDesc(expenses).map((e) => [e.date, e.category, e.amount.toFixed(2), esc(e.description)].join(",")),
  ];
  const blob = new Blob(["\uFEFF" + rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
