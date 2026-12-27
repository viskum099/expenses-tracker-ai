"use client";

import Link from "next/link";
import { CategoryChart, MonthlyChart } from "@/components/Charts";
import EmptyState from "@/components/EmptyState";
import ExpenseList from "@/components/ExpenseList";
import Skeleton from "@/components/Skeleton";
import SummaryCards from "@/components/SummaryCards";
import { useExpenses } from "@/lib/ExpensesContext";
import { exportToCSV, sortByDateDesc, todayISO } from "@/lib/utils";

export default function DashboardPage() {
  const { expenses, loading } = useExpenses();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-500">An overview of where your money goes.</p>
        </div>
        <button
          className="btn-secondary"
          disabled={loading || expenses.length === 0}
          onClick={() => exportToCSV(expenses, `expenses-${todayISO()}.csv`)}
        >
          Export Data
        </button>
      </div>
      {loading ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
          <Skeleton className="h-72" />
        </>
      ) : expenses.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <SummaryCards expenses={expenses} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2"><MonthlyChart expenses={expenses} /></div>
            <CategoryChart expenses={expenses} />
          </div>
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="font-semibold">Recent expenses</h3>
              <Link href="/expenses" className="text-sm font-medium text-brand-600 hover:underline">View all →</Link>
            </div>
            <ExpenseList expenses={sortByDateDesc(expenses).slice(0, 5)} compact />
          </div>
        </>
      )}
    </div>
  );
}
