"use client";

import { useState } from "react";
import { useExpenses } from "@/lib/ExpensesContext";
import { CATEGORY_STYLES, type Expense } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useExpenseEditor } from "./AppShell";
import Modal from "./Modal";
import { useToast } from "./Toast";

export default function ExpenseList({ expenses, compact = false }: { expenses: Expense[]; compact?: boolean }) {
  const { deleteExpense, restoreExpense } = useExpenses();
  const openEditor = useExpenseEditor();
  const toast = useToast();
  const [confirming, setConfirming] = useState<Expense | null>(null);

  const doDelete = () => {
    if (!confirming) return;
    const removed = confirming;
    deleteExpense(removed.id);
    setConfirming(null);
    toast({ kind: "info", message: "Expense deleted.", action: { label: "Undo", onClick: () => restoreExpense(removed) } });
  };

  return (
    <>
      <ul className="divide-y divide-slate-100">
        {expenses.map((e) => (
          <li key={e.id} className="group flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 sm:px-5">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg ${CATEGORY_STYLES[e.category].badge}`}>{CATEGORY_STYLES[e.category].icon}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-900">{e.description}</p>
              <p className="text-xs text-slate-500">
                {formatDate(e.date)} · <span className={`rounded px-1.5 py-0.5 ${CATEGORY_STYLES[e.category].badge}`}>{e.category}</span>
              </p>
            </div>
            <p className="shrink-0 font-semibold tabular-nums text-slate-900">{formatCurrency(e.amount)}</p>
            {!compact && (
              <div className="flex shrink-0 gap-1 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                <button aria-label={`Edit ${e.description}`} title="Edit" onClick={() => openEditor(e)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-brand-50 hover:text-brand-600">✎</button>
                <button aria-label={`Delete ${e.description}`} title="Delete" onClick={() => setConfirming(e)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">🗑</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Modal open={!!confirming} onClose={() => setConfirming(null)} title="Delete expense?">
        <p className="text-sm text-slate-600">
          This will remove <span className="font-medium text-slate-900">{confirming?.description}</span> ({confirming && formatCurrency(confirming.amount)}).
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn-secondary" onClick={() => setConfirming(null)}>Cancel</button>
          <button className="btn-danger" onClick={doDelete}>Delete</button>
        </div>
      </Modal>
    </>
  );
}
