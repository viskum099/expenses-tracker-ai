"use client";

import { useState, type FormEvent } from "react";
import { CATEGORIES, CATEGORY_STYLES, type Expense, type ExpenseInput } from "@/lib/types";
import { todayISO, validateExpense, type FormErrors } from "@/lib/utils";

interface Props {
  initial?: Expense;
  onSubmit: (input: ExpenseInput) => void;
  onCancel: () => void;
}

export default function ExpenseForm({ initial, onSubmit, onCancel }: Props) {
  const [values, setValues] = useState({
    date: initial?.date ?? todayISO(),
    amount: initial ? initial.amount.toFixed(2) : "",
    category: initial?.category ?? "Food",
    description: initial?.description ?? "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof typeof values, v: string) => {
    const next = { ...values, [k]: v };
    setValues(next);
    if (touched) setErrors(validateExpense(next));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validateExpense(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 250)); // brief feedback
    onSubmit({
      date: values.date,
      amount: Math.round(Number(values.amount) * 100) / 100,
      category: values.category as ExpenseInput["category"],
      description: values.description.trim(),
    });
    setSubmitting(false);
  };

  const err = (k: keyof FormErrors) => errors[k] && <p className="mt-1 text-xs text-rose-600">{errors[k]}</p>;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="amount" className="label">Amount (USD)</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
            <input id="amount" inputMode="decimal" autoFocus placeholder="0.00" value={values.amount}
              onChange={(e) => set("amount", e.target.value)}
              className={`input pl-7 ${errors.amount ? "input-error" : ""}`} />
          </div>
          {err("amount")}
        </div>
        <div>
          <label htmlFor="date" className="label">Date</label>
          <input id="date" type="date" max={todayISO()} value={values.date}
            onChange={(e) => set("date", e.target.value)}
            className={`input ${errors.date ? "input-error" : ""}`} />
          {err("date")}
        </div>
      </div>
      <div>
        <span className="label">Category</span>
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((c) => (
            <button type="button" key={c} onClick={() => set("category", c)}
              className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition ${values.category === c ? "border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-100" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              <span className="text-lg">{CATEGORY_STYLES[c].icon}</span>{c}
            </button>
          ))}
        </div>
        {err("category")}
      </div>
      <div>
        <label htmlFor="description" className="label">Description</label>
        <input id="description" placeholder="e.g. Lunch at the café" maxLength={140} value={values.description}
          onChange={(e) => set("description", e.target.value)}
          className={`input ${errors.description ? "input-error" : ""}`} />
        {err("description")}
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
          {initial ? "Save changes" : "Add expense"}
        </button>
      </div>
    </form>
  );
}
