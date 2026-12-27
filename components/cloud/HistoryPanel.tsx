"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { formatMoment, useCloud } from "@/lib/cloud/CloudContext";
import { downloadReport, TEMPLATES } from "@/lib/cloud/reports";
import { SERVICES } from "@/lib/cloud/services";
import type { ExportRun } from "@/lib/cloud/types";
import ReportTable from "./ReportTable";
import ServiceTile from "./ServiceTile";

const BADGES: Record<ExportRun["status"], { label: string; style: string }> = {
  running: { label: "Running", style: "bg-brand-50 text-brand-700" },
  done: { label: "Done", style: "bg-emerald-100 text-emerald-800" },
  failed: { label: "Failed", style: "bg-rose-100 text-rose-700" },
};

export default function HistoryPanel() {
  const { runs, startExport } = useCloud();
  const [viewing, setViewing] = useState<ExportRun | null>(null);

  if (runs.length === 0) return <div className="card px-6 py-16 text-center text-sm text-slate-500">No exports yet. Everything you send or schedule will be listed here.</div>;
  return (
    <>
      <ul className="card divide-y divide-slate-100">
        {runs.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-5">
            <ServiceTile service={r.service} />
            <div className="min-w-0 flex-1 basis-56">
              <p className="break-words font-medium">
                {TEMPLATES[r.template].name} to {r.recipient ?? SERVICES[r.service].name}
                <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${BADGES[r.status].style}`}>{BADGES[r.status].label}</span>
              </p>
              <p className="text-sm text-slate-500">
                {formatMoment(r.startedAt)}{r.trigger === "schedule" && ", scheduled"}{r.report && ` · ${r.report.period} · ${r.report.count} expense${r.report.count === 1 ? "" : "s"}`}
              </p>
              {r.status === "failed" && <p className="text-sm text-rose-700">{r.message}</p>}
              {r.status === "running" && (
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-600">
                  <div role="progressbar" aria-label={r.message} aria-valuenow={r.progress} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-40 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-brand-600 transition-all duration-500" style={{ width: `${Math.max(r.progress, 8)}%` }} />
                  </div>
                  {r.message}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              {r.report && r.status === "done" && <button className="btn-secondary" onClick={() => setViewing(r)}>View</button>}
              {r.status !== "running" && <button className="btn-secondary" onClick={() => startExport(r)}>{r.status === "failed" ? "Try again" : "Run again"}</button>}
            </div>
          </li>
        ))}
      </ul>
      {viewing?.report && (
        <Modal open onClose={() => setViewing(null)} title={`${viewing.report.title}, ${viewing.report.period}`}>
          <p className="mb-3 text-sm text-slate-500">As sent {formatMoment(viewing.startedAt)}. Later changes to your expenses aren&apos;t included.</p>
          <div className="max-h-[50vh] overflow-y-auto rounded-lg border border-slate-200">
            <ReportTable report={viewing.report} spreadsheet={viewing.service === "google-sheets"} maxRows={200} />
          </div>
          <div className="mt-4 flex justify-end"><button className="btn-primary" onClick={() => downloadReport(viewing.report!)}>Download CSV</button></div>
        </Modal>
      )}
    </>
  );
}
