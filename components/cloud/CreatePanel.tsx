"use client";

import { useMemo, useState } from "react";
import { useExpenses } from "@/lib/ExpensesContext";
import { formatMoment, useCloud } from "@/lib/cloud/CloudContext";
import { buildReport, PERIOD_LABELS, TEMPLATE_IDS, TEMPLATES } from "@/lib/cloud/reports";
import { isEmail, isStorageService, SERVICE_IDS, SERVICES } from "@/lib/cloud/services";
import type { PeriodId, ServiceId, StorageServiceId, TemplateId } from "@/lib/cloud/types";
import { formatCurrency } from "@/lib/utils";
import ConnectDialog from "./ConnectDialog";
import ReportTable from "./ReportTable";
import ServiceTile from "./ServiceTile";
import ShareDialog from "./ShareDialog";

const option = (active: boolean) =>
  `rounded-xl border p-3 text-left transition ${active ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"}`;

/** Choose a report, choose where it goes, see it before it leaves. */
export default function CreatePanel() {
  const { expenses } = useExpenses();
  const { connections, startExport } = useCloud();
  const [template, setTemplate] = useState<TemplateId>("monthly-summary");
  const [period, setPeriod] = useState<PeriodId>(TEMPLATES["monthly-summary"].defaultPeriod);
  const [service, setService] = useState<ServiceId>("device");
  const [recipient, setRecipient] = useState("");
  const [note, setNote] = useState("");
  const [connecting, setConnecting] = useState<StorageServiceId | null>(null);
  const [sharing, setSharing] = useState(false);

  const report = useMemo(() => buildReport(expenses, template, period), [expenses, template, period]);
  const { name } = SERVICES[service];
  const connection = isStorageService(service) ? connections[service] : undefined;
  const needsConnection = isStorageService(service) && !connection;

  const submit = () => {
    if (needsConnection) return setConnecting(service as StorageServiceId);
    startExport({ template, period, service, recipient: service === "email" ? recipient.trim() : undefined });
  };
  const action = needsConnection ? `Connect ${name}` : service === "device" ? "Download CSV" : service === "email" ? "Send email" : `Send to ${name}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <div className="space-y-6">
        <fieldset>
          <legend className="mb-2 font-semibold">Report</legend>
          <div className="space-y-2">
            {TEMPLATE_IDS.map((id) => (
              <button key={id} type="button" aria-pressed={template === id} className={`block w-full ${option(template === id)}`}
                onClick={() => { setTemplate(id); setPeriod(TEMPLATES[id].defaultPeriod); }}>
                <span className="block text-sm font-medium text-slate-900">{TEMPLATES[id].name}</span>
                <span className="block text-xs text-slate-500">{TEMPLATES[id].purpose}</span>
              </button>
            ))}
          </div>
          <label htmlFor="export-period" className="label mt-3">Period</label>
          <select id="export-period" className="input" value={period} onChange={(e) => setPeriod(e.target.value as PeriodId)}>
            {Object.entries(PERIOD_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </fieldset>

        <fieldset>
          <legend className="mb-2 font-semibold">Send to</legend>
          <div className="grid grid-cols-2 gap-2">
            {SERVICE_IDS.map((id) => (
              <button key={id} type="button" aria-pressed={service === id} className={`flex items-center gap-2.5 ${option(service === id)}`} onClick={() => setService(id)}>
                <ServiceTile service={id} />
                <span className="min-w-0 text-sm font-medium leading-tight">{SERVICES[id].name}</span>
              </button>
            ))}
          </div>
        </fieldset>

        {service === "email" && (
          <div className="space-y-3">
            <div>
              <label htmlFor="email-to" className="label">To</label>
              <input id="email-to" type="email" className="input" placeholder="accountant@example.com" value={recipient} onChange={(e) => setRecipient(e.target.value)} />
            </div>
            <div>
              <label htmlFor="email-note" className="label">Message (optional)</label>
              <textarea id="email-note" rows={2} className="input" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
        )}
        {connection && (
          <p className="text-sm text-slate-500">
            Saves to “{connection.folder}”. {connection.lastSyncedAt ? `Last synced ${formatMoment(connection.lastSyncedAt)}.` : "Not synced yet."}
          </p>
        )}

        <button className="btn-primary w-full" onClick={submit} disabled={!needsConnection && (!report || (service === "email" && !isEmail(recipient)))}>{action}</button>
      </div>

      <section aria-label="Report preview" className="min-w-0">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-semibold">{TEMPLATES[template].name}</h2>
            <p className="text-sm text-slate-500">
              {report ? `${report.period} · ${report.count} expense${report.count === 1 ? "" : "s"} · ${formatCurrency(report.total)}` : PERIOD_LABELS[period]}
            </p>
          </div>
          <button className="btn-secondary shrink-0" disabled={!report} onClick={() => setSharing(true)}>Share link</button>
        </div>
        <div className="card overflow-hidden">
          {service === "email" && (
            <dl className="space-y-1 border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <div className="flex gap-2"><dt className="text-slate-500">To</dt><dd className="min-w-0 truncate">{recipient || "Add a recipient"}</dd></div>
              <div className="flex gap-2"><dt className="text-slate-500">Subject</dt><dd className="font-medium">Your {TEMPLATES[template].name}{report && `: ${report.period}`}</dd></div>
              {note && <p className="whitespace-pre-wrap break-words pt-2">{note}</p>}
            </dl>
          )}
          {report ? (
            <ReportTable report={report} spreadsheet={service === "google-sheets"} maxRows={25} />
          ) : (
            <p className="px-6 py-16 text-center text-sm text-slate-500">No expenses in this period. Choose another one.</p>
          )}
        </div>
      </section>

      {connecting && <ConnectDialog service={connecting} onClose={() => setConnecting(null)} />}
      {sharing && report && <ShareDialog report={report} onClose={() => setSharing(false)} />}
    </div>
  );
}
