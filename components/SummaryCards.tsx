"use client";

import { useMemo } from "react";
import { CATEGORY_STYLES, type Category, type Expense } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export default function SummaryCards({ expenses }: { expenses: Expense[] }) {
  const stats = useMemo(() => {
    const now = new Date();
    const ym = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, "0")}`;
    const thisMonth = ym(now.getFullYear(), now.getMonth());
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonth = ym(prev.getFullYear(), prev.getMonth());
    let total = 0, month = 0, last = 0;
    const byCat = new Map<Category, number>();
    for (const e of expenses) {
      total += e.amount;
      if (e.date.startsWith(thisMonth)) month += e.amount;
      if (e.date.startsWith(lastMonth)) last += e.amount;
      byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount);
    }
    const top = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
    const change = last > 0 ? ((month - last) / last) * 100 : null;
    return { total, month, change, top, count: expenses.length, avg: expenses.length ? total / expenses.length : 0 };
  }, [expenses]);

  const cards = [
    { label: "Total spending", value: formatCurrency(stats.total), sub: `${stats.count} expense${stats.count === 1 ? "" : "s"}` },
    {
      label: "This month", value: formatCurrency(stats.month),
      sub: stats.change === null ? "No data for last month" : `${stats.change >= 0 ? "▲" : "▼"} ${Math.abs(stats.change).toFixed(0)}% vs last month`,
      subClass: stats.change === null ? "" : stats.change > 0 ? "text-rose-600" : "text-emerald-600",
    },
    {
      label: "Top category", value: stats.top ? `${CATEGORY_STYLES[stats.top[0]].icon} ${stats.top[0]}` : "—",
      sub: stats.top ? `${formatCurrency(stats.top[1])} (${((stats.top[1] / stats.total) * 100).toFixed(0)}%)` : "No expenses yet",
    },
    { label: "Average expense", value: formatCurrency(stats.avg), sub: "Per transaction" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="card p-5">
          <p className="text-sm font-medium text-slate-500">{c.label}</p>
          <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-slate-900">{c.value}</p>
          <p className={`mt-1 text-xs ${c.subClass || "text-slate-500"}`}>{c.sub}</p>
        </div>
      ))}
    </div>
  );
}
