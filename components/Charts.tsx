"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, CATEGORY_STYLES, type Expense } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export function MonthlyChart({ expenses, months = 6 }: { expenses: Expense[]; months?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const data = useMemo(() => {
    const now = new Date();
    return Array.from({ length: months }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const total = expenses.filter((e) => e.date.startsWith(key)).reduce((s, e) => s + e.amount, 0);
      return { label: d.toLocaleDateString("en-US", { month: "short" }), full: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }), total };
    });
  }, [expenses, months]);
  const max = Math.max(...data.map((d) => d.total), 1);

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h3 className="font-semibold text-slate-900">Monthly spending</h3>
        <span className="text-xs text-slate-500">
          {hover !== null ? `${data[hover].full}: ${formatCurrency(data[hover].total)}` : `Last ${months} months`}
        </span>
      </div>
      <div className="flex h-56 items-end gap-2 sm:gap-4">
        {data.map((d, i) => (
          <div key={d.full} className="flex h-full flex-1 flex-col items-center justify-end gap-2"
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="text-[10px] font-medium text-slate-500 sm:text-xs">{d.total > 0 ? formatCurrency(d.total).replace(/\.\d+$/, "") : ""}</span>
            <div className="w-full rounded-t-md transition-all duration-300"
              style={{ height: `${(d.total / max) * 75}%`, minHeight: d.total > 0 ? 4 : 2, background: i === data.length - 1 ? "#4f46e5" : hover === i ? "#818cf8" : "#c7d2fe" }} />
            <span className="text-xs text-slate-500">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CategoryChart({ expenses }: { expenses: Expense[] }) {
  const { rows, total } = useMemo(() => {
    const totals = CATEGORIES.map((c) => ({ category: c, total: expenses.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0) }));
    const total = totals.reduce((s, r) => s + r.total, 0);
    return { rows: totals.filter((r) => r.total > 0).sort((a, b) => b.total - a.total), total };
  }, [expenses]);

  // donut
  const R = 60, C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="card p-5">
      <h3 className="mb-4 font-semibold text-slate-900">By category</h3>
      {rows.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">No data yet</p>
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
          <svg viewBox="0 0 160 160" className="h-40 w-40 shrink-0 -rotate-90">
            <circle cx="80" cy="80" r={R} fill="none" stroke="#f1f5f9" strokeWidth="22" />
            {rows.map((r) => {
              const len = (r.total / total) * C;
              const el = (
                <circle key={r.category} cx="80" cy="80" r={R} fill="none" stroke={CATEGORY_STYLES[r.category].color}
                  strokeWidth="22" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset}>
                  <title>{`${r.category}: ${formatCurrency(r.total)}`}</title>
                </circle>
              );
              offset += len;
              return el;
            })}
          </svg>
          <ul className="w-full space-y-2">
            {rows.map((r) => (
              <li key={r.category} className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_STYLES[r.category].color }} />
                  {r.category}
                </span>
                <span className="text-slate-500"><span className="font-medium text-slate-900">{formatCurrency(r.total)}</span> · {((r.total / total) * 100).toFixed(0)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
