import { useMemo } from "react";
import { getDatePresets } from "@/lib/export/presets";
import { isRangeInvalid, matchIgnoringCategory } from "@/lib/export/query";
import type { ExportQuery } from "@/lib/export/types";
import { CATEGORIES, CATEGORY_STYLES, type Category, type Expense } from "@/lib/types";

interface Props {
  expenses: Expense[];
  query: ExportQuery;
  onChange: (patch: Partial<ExportQuery>) => void;
}

const chip = (active: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-medium transition ${active ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`;

/** Chooses which records go into the export: dates, categories and any search carried over from the page. */
export default function ScopeFilters({ expenses, query, onChange }: Props) {
  const presets = useMemo(() => getDatePresets(), []);
  const invalid = isRangeInvalid(query);
  const counts = useMemo(() => {
    const map = new Map<Category, number>();
    for (const e of matchIgnoringCategory(expenses, query)) map.set(e.category, (map.get(e.category) ?? 0) + 1);
    return map;
  }, [expenses, query]);

  const allSelected = query.categories.length === CATEGORIES.length;
  const toggle = (category: Category) =>
    onChange({
      categories: CATEGORIES.filter((c) => (c === category ? !query.categories.includes(c) : query.categories.includes(c))),
    });

  return (
    <>
      <fieldset>
        <legend className="label">Date range</legend>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {presets.map((p) => {
            const active = query.from === p.from && query.to === p.to;
            return (
              <button key={p.label} type="button" aria-pressed={active} className={chip(active)} onClick={() => onChange({ from: p.from, to: p.to })}>
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(["from", "to"] as const).map((key) => (
            <label key={key} className="text-xs text-slate-500">
              {key === "from" ? "Start date" : "End date"}
              <input type="date" value={query[key]} onChange={(e) => onChange({ [key]: e.target.value })}
                aria-invalid={invalid} aria-describedby={invalid ? "export-range-error" : undefined}
                className={`input mt-1 px-2 ${invalid ? "input-error" : ""}`} />
            </label>
          ))}
        </div>
        {invalid && <p id="export-range-error" role="alert" className="mt-1 text-xs text-rose-600">The start date is after the end date.</p>}
      </fieldset>

      <fieldset>
        <legend className="label">Categories</legend>
        <button type="button" className="mb-1 text-xs font-medium text-brand-600 hover:underline"
          onClick={() => onChange({ categories: allSelected ? [] : [...CATEGORIES] })}>
          {allSelected ? "Clear all" : "Select all"}
        </button>
        <div>
          {CATEGORIES.map((c) => (
            <label key={c} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm text-slate-700 hover:bg-slate-100">
              <input type="checkbox" checked={query.categories.includes(c)} onChange={() => toggle(c)} className="h-4 w-4 accent-brand-600" />
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_STYLES[c].color }} />
              {c}
              <span className="ml-auto text-xs tabular-nums text-slate-500">{counts.get(c) ?? 0}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {query.search.trim() && (
        <div>
          <span className="label">Search</span>
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-brand-500 bg-brand-50 py-1 pl-3 pr-2 text-xs font-medium text-brand-700">
            <span className="truncate">Matching “{query.search.trim()}”</span>
            <button type="button" aria-label="Remove search" className="hover:text-brand-600" onClick={() => onChange({ search: "" })}>✕</button>
          </span>
        </div>
      )}
    </>
  );
}
