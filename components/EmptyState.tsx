"use client";

import { useExpenses } from "@/lib/ExpensesContext";
import { makeSampleData } from "@/lib/sampleData";
import { useExpenseEditor } from "./AppShell";
import { useToast } from "./Toast";

export default function EmptyState() {
  const openEditor = useExpenseEditor();
  const { replaceAll } = useExpenses();
  const toast = useToast();
  return (
    <div className="card flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-2xl">💸</div>
      <h2 className="text-lg font-semibold text-slate-900">No expenses yet</h2>
      <p className="mt-1 max-w-sm text-sm text-slate-500">Start tracking by adding your first expense, or load sample data to explore the app.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button className="btn-primary" onClick={() => openEditor()}>+ Add first expense</button>
        <button className="btn-secondary" onClick={() => { replaceAll(makeSampleData()); toast({ kind: "success", message: "Sample data loaded." }); }}>Load sample data</button>
      </div>
    </div>
  );
}
