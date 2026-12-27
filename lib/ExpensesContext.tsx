"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Expense, ExpenseInput } from "./types";
import { generateId } from "./utils";

const STORAGE_KEY = "expense-tracker:v1";

interface ExpensesContextValue {
  expenses: Expense[];
  loading: boolean;
  error: string | null;
  addExpense: (input: ExpenseInput) => Expense;
  updateExpense: (id: string, input: ExpenseInput) => void;
  deleteExpense: (id: string) => void;
  restoreExpense: (expense: Expense) => void;
  replaceAll: (expenses: Expense[]) => void;
}

const ExpensesContext = createContext<ExpensesContextValue | null>(null);

function isExpense(x: unknown): x is Expense {
  if (!x || typeof x !== "object") return false;
  const e = x as Record<string, unknown>;
  return typeof e.id === "string" && typeof e.date === "string" && typeof e.amount === "number" &&
    typeof e.category === "string" && typeof e.description === "string";
}

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setExpenses(parsed.filter(isExpense));
      }
    } catch {
      setError("Saved data could not be read. Starting with an empty list.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch {
      setError("Could not save to local storage (it may be full or disabled).");
    }
  }, [expenses, loading]);

  const addExpense = useCallback((input: ExpenseInput) => {
    const expense: Expense = { ...input, id: generateId(), createdAt: new Date().toISOString() };
    setExpenses((prev) => [expense, ...prev]);
    return expense;
  }, []);

  const updateExpense = useCallback((id: string, input: ExpenseInput) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...input } : e)));
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const restoreExpense = useCallback((expense: Expense) => {
    setExpenses((prev) => (prev.some((e) => e.id === expense.id) ? prev : [expense, ...prev]));
  }, []);

  const replaceAll = useCallback((list: Expense[]) => setExpenses(list), []);

  const value = useMemo(
    () => ({ expenses, loading, error, addExpense, updateExpense, deleteExpense, restoreExpense, replaceAll }),
    [expenses, loading, error, addExpense, updateExpense, deleteExpense, restoreExpense, replaceAll],
  );

  return <ExpensesContext.Provider value={value}>{children}</ExpensesContext.Provider>;
}

export function useExpenses() {
  const ctx = useContext(ExpensesContext);
  if (!ctx) throw new Error("useExpenses must be used inside ExpensesProvider");
  return ctx;
}
