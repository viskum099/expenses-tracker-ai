"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CloudProvider } from "@/lib/cloud/CloudContext";
import { ExpensesProvider, useExpenses } from "@/lib/ExpensesContext";
import type { Expense } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import ActivityIndicator from "./cloud/ActivityIndicator";
import ExpenseForm from "./ExpenseForm";
import Modal from "./Modal";
import { ToastProvider, useToast } from "./Toast";

const EditorContext = createContext<(expense?: Expense) => void>(() => {});
export const useExpenseEditor = () => useContext(EditorContext);

function Editor({ children }: { children: ReactNode }) {
  const { addExpense, updateExpense } = useExpenses();
  const toast = useToast();
  const [state, setState] = useState<{ open: boolean; expense?: Expense }>({ open: false });
  const open = useCallback((expense?: Expense) => setState({ open: true, expense }), []);
  const close = useCallback(() => setState({ open: false }), []);
  return (
    <EditorContext.Provider value={open}>
      {children}
      <Modal open={state.open} onClose={close} title={state.expense ? "Edit expense" : "Add expense"}>
        <ExpenseForm
          key={state.expense?.id ?? "new"}
          initial={state.expense}
          onCancel={close}
          onSubmit={(input) => {
            if (state.expense) {
              updateExpense(state.expense.id, input);
              toast({ kind: "success", message: "Expense updated." });
            } else {
              addExpense(input);
              toast({ kind: "success", message: `Added ${formatCurrency(input.amount)} for ${input.category}.` });
            }
            close();
          }}
        />
      </Modal>
    </EditorContext.Provider>
  );
}

function Nav() {
  const pathname = usePathname();
  const openEditor = useExpenseEditor();
  const links = [
    { href: "/", label: "Dashboard" },
    { href: "/expenses", label: "Expenses" },
    { href: "/exports", label: "Exports" },
  ];
  // People opening a share link see only the report.
  if (pathname === "/shared") return null;
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">$</span>
          <span className="hidden sm:inline">Spendwise</span>
        </Link>
        <nav className="flex items-center gap-1">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className={`rounded-lg px-2 py-2 text-sm font-medium transition sm:px-3 ${pathname === l.href ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <button className="btn-primary" onClick={() => openEditor()}>
          <span className="text-base leading-none">+</span><span className="hidden sm:inline">Add expense</span>
        </button>
      </div>
    </header>
  );
}

function StorageError() {
  const { error } = useExpenses();
  if (!error) return null;
  return <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6"><div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</div></div>;
}

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ExpensesProvider>
        <CloudProvider>
          <Editor>
            <Nav />
            <StorageError />
            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
            <ActivityIndicator />
          </Editor>
        </CloudProvider>
      </ExpensesProvider>
    </ToastProvider>
  );
}
