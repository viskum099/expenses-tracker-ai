"use client";

import { CATEGORIES, type ExpenseFilters } from "@/lib/types";
import { toISO } from "@/lib/utils";

export const EMPTY_FILTERS: ExpenseFilters = { search: "", category: "All", from: "", to: "" };

export default function FilterBar({ filters, onChange }: { filters: ExpenseFilters; onChange: (f: ExpenseFilters) => void }) {
  const set = <K extends keyof ExpenseFilters>(k: K, v: ExpenseFilters[K]) => onChange({ ...filters, [k]: v });
  const now = new Date();
  const presets = [
    { label: "This month", from: toISO(new Date(now.getFullYear(), now.getMonth(), 1)), to: toISO(now) },
    { label: "Last 30 days", from: toISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)), to: toISO(now) },
    { label: "This year", from: `${now.getFullYear()}-01-01`, to: toISO(now) },
  ];
  const active = filters.search || filters.category !== "All" || filters.from || filters.to;
  const rangeInvalid = filters.from && filters.to && filters.from > filters.to;

  return (
    <div className="card space-y-3 p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-4">
          <label htmlFor="search" className="label">Search</label>
          <input id="search" className="input" placeholder="Search descriptions…" value={filters.search} onChange={(e) => set("search", e.target.value)} />
        </div>
        <div className="md:col-span-3">
          <label htmlFor="category" className="label">Category</label>
          <select id="category" className="input" value={filters.category} onChange={(e) => set("category", e.target.value as ExpenseFilters["category"])}>
            <option value="All">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="md:col-span-5">
          <span className="label">Date range</span>
          <div className="flex items-center gap-2">
            <input aria-label="From date" type="date" className={`input ${rangeInvalid ? "input-error" : ""}`} value={filters.from} onChange={(e) => set("from", e.target.value)} />
            <span className="text-slate-400">–</span>
            <input aria-label="To date" type="date" className={`input ${rangeInvalid ? "input-error" : ""}`} value={filters.to} onChange={(e) => set("to", e.target.value)} />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((p) => (
          <button key={p.label} onClick={() => onChange({ ...filters, from: p.from, to: p.to })}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${filters.from === p.from && filters.to === p.to ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
            {p.label}
          </button>
        ))}
        {active && <button onClick={() => onChange(EMPTY_FILTERS)} className="ml-auto text-xs font-medium text-brand-600 hover:underline">Clear filters</button>}
      </div>
      {rangeInvalid && <p className="text-xs text-rose-600">“From” date is after “To” date — no results will match.</p>}
    </div>
  );
}
