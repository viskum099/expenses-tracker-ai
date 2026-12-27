"use client";

import { useState } from "react";
import ConnectionsPanel from "@/components/cloud/ConnectionsPanel";
import CreatePanel from "@/components/cloud/CreatePanel";
import HistoryPanel from "@/components/cloud/HistoryPanel";
import LinksPanel from "@/components/cloud/LinksPanel";
import SchedulesPanel from "@/components/cloud/SchedulesPanel";
import EmptyState from "@/components/EmptyState";
import Skeleton from "@/components/Skeleton";
import { useCloud } from "@/lib/cloud/CloudContext";
import { useExpenses } from "@/lib/ExpensesContext";

const TABS = {
  create: { label: "Create", Panel: CreatePanel },
  connections: { label: "Connections", Panel: ConnectionsPanel },
  schedules: { label: "Schedules", Panel: SchedulesPanel },
  history: { label: "History", Panel: HistoryPanel },
  links: { label: "Shared links", Panel: LinksPanel },
};
type TabId = keyof typeof TABS;

export default function ExportsPage() {
  const { expenses } = useExpenses();
  const { ready, connections, schedules, runs, links } = useCloud();
  const [tab, setTab] = useState<TabId>("create");
  const { Panel } = TABS[tab];
  const counts: Partial<Record<TabId, number>> = {
    connections: Object.keys(connections).length,
    schedules: schedules.length,
    history: runs.length,
    links: links.length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Exports</h1>
        <p className="text-sm text-slate-500">Send reports to the tools you use, on a schedule or right now.</p>
      </div>
      {!ready ? (
        <Skeleton className="h-96" />
      ) : expenses.length === 0 && runs.length === 0 && links.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <p className="rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
            Demo: email and cloud services are simulated, so nothing is sent to them. Downloads, share links and QR codes are real.
          </p>
          <nav aria-label="Export sections" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
            {(Object.keys(TABS) as TabId[]).map((id) => (
              <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}
                className={`shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition ${tab === id ? "border-brand-600 text-brand-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}>
                {TABS[id].label}
                {!!counts[id] && <span className="ml-1.5 text-xs tabular-nums text-slate-500">{counts[id]}</span>}
              </button>
            ))}
          </nav>
          <Panel />
        </>
      )}
    </div>
  );
}
