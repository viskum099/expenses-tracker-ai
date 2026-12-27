"use client";

import { useMemo, useState } from "react";
import EmptyState from "@/components/EmptyState";
import ExpenseList from "@/components/ExpenseList";
import FilterBar, { EMPTY_FILTERS } from "@/components/FilterBar";
import Skeleton from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { useExpenses } from "@/lib/ExpensesContext";
import type { ExpenseFilters } from "@/lib/types";
import { exportToCSV, filterExpenses, formatCurrency, sortByDateDesc, todayISO } from "@/lib/utils";

export default function ExpensesPage() {
  const { expenses, loading } = useExpenses();
  const toast = useToast();
  const [filters, setFilters] = useState<ExpenseFilters>(EMPTY_FILTERS);
  const filtered = useMemo(() => sortByDateDesc(filterExpenses(expenses, filters)), [expenses, filters]);
  const total = filtered.reduce((s, e) => s + e.amount, 0);

  const handleExport = () => {
    try {
      exportToCSV(filtered, `expenses-${todayISO()}.csv`);
      toast({ kind: "success", message: `Exported ${filtered.length} expense${filtered.length === 1 ? "" : "s"} to CSV.` });
    } catch {
      toast({ kind: "error", message: "Export failed. Please try again." });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Expenses</h1>
          <p className="text-sm text-slate-500">Search, filter, edit and export your expenses.</p>
        </div>
        <button className="btn-secondary" onClick={handleExport} disabled={loading || filtered.length === 0}>⬇ Export CSV</button>
      </div>
      {loading ? (
        <Skeleton className="h-96" />
      ) : expenses.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <FilterBar filters={filters} onChange={setFilters} />
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 text-sm">
              <span className="text-slate-500">{filtered.length} of {expenses.length} expenses</span>
              <span>Total: <span className="font-semibold tabular-nums">{formatCurrency(total)}</span></span>
            </div>
            {filtered.length ? (
              <ExpenseList expenses={filtered} />
            ) : (
              <div className="px-6 py-14 text-center text-sm text-slate-500">
                No expenses match your filters.{" "}
                <button className="font-medium text-brand-600 hover:underline" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
