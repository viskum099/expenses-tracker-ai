export const CATEGORIES = ["Food", "Transportation", "Entertainment", "Shopping", "Bills", "Other"] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  category: Category;
  description: string;
  createdAt: string;
}

export type ExpenseInput = Omit<Expense, "id" | "createdAt">;

export interface ExpenseFilters {
  search: string;
  category: Category | "All";
  from: string;
  to: string;
}

export const CATEGORY_STYLES: Record<Category, { color: string; badge: string; icon: string }> = {
  Food: { color: "#f97316", badge: "bg-orange-100 text-orange-700", icon: "🍔" },
  Transportation: { color: "#0ea5e9", badge: "bg-sky-100 text-sky-700", icon: "🚗" },
  Entertainment: { color: "#a855f7", badge: "bg-purple-100 text-purple-700", icon: "🎬" },
  Shopping: { color: "#ec4899", badge: "bg-pink-100 text-pink-700", icon: "🛍️" },
  Bills: { color: "#10b981", badge: "bg-emerald-100 text-emerald-700", icon: "🧾" },
  Other: { color: "#64748b", badge: "bg-slate-100 text-slate-700", icon: "📦" },
};
