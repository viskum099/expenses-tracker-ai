"use client";

import { useState, type FormEvent } from "react";
import { formatMoment, useCloud } from "@/lib/cloud/CloudContext";
import { PERIOD_LABELS, TEMPLATE_IDS, TEMPLATES } from "@/lib/cloud/reports";
import { describeTiming, WEEKDAYS } from "@/lib/cloud/schedule";
import { isEmail, isStorageService, SERVICES, STORAGE_SERVICES } from "@/lib/cloud/services";
import type { Frequency, PeriodId, ServiceId, TemplateId } from "@/lib/cloud/types";
import ServiceTile from "./ServiceTile";

const FREQUENCIES: Record<Frequency, string> = {
  "on-change": "When expenses change",
  daily: "Every day",
  weekly: "Every week",
  monthly: "Every month",
};

export default function SchedulesPanel() {
  const { schedules, connections, addSchedule, toggleSchedule, removeSchedule } = useCloud();
  const [template, setTemplate] = useState<TemplateId>("full-backup");
  const [period, setPeriod] = useState<PeriodId>("all");
  const [service, setService] = useState<ServiceId>("email");
  const [recipient, setRecipient] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("weekly");
  const [time, setTime] = useState("09:00");
  const [weekday, setWeekday] = useState(1);
  const [monthday, setMonthday] = useState(1);

  const destinations: ServiceId[] = ["email", ...STORAGE_SERVICES.filter((s) => connections[s])];
  const valid = destinations.includes(service) && time !== "" && (service !== "email" || isEmail(recipient));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    addSchedule({ template, period, service, recipient: service === "email" ? recipient.trim() : undefined, frequency, time, weekday, monthday });
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <form onSubmit={submit} className="card space-y-4 p-5">
        <h2 className="font-semibold">New schedule</h2>
        <div>
          <label htmlFor="s-template" className="label">Report</label>
          <select id="s-template" className="input" value={template}
            onChange={(e) => { const id = e.target.value as TemplateId; setTemplate(id); setPeriod(TEMPLATES[id].defaultPeriod); }}>
            {TEMPLATE_IDS.map((id) => <option key={id} value={id}>{TEMPLATES[id].name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="s-period" className="label">Period</label>
          <select id="s-period" className="input" value={period} onChange={(e) => setPeriod(e.target.value as PeriodId)}>
            {Object.entries(PERIOD_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="s-service" className="label">Send to</label>
          <select id="s-service" className="input" value={service} onChange={(e) => setService(e.target.value as ServiceId)}>
            {destinations.map((id) => <option key={id} value={id}>{SERVICES[id].name}</option>)}
          </select>
          {destinations.length === 1 && <p className="mt-1 text-xs text-slate-500">Connect a cloud service to see it here.</p>}
        </div>
        {service === "email" && (
          <div>
            <label htmlFor="s-recipient" className="label">Email address</label>
            <input id="s-recipient" type="email" className="input" placeholder="you@example.com" value={recipient} onChange={(e) => setRecipient(e.target.value)} />
          </div>
        )}
        <div>
          <label htmlFor="s-frequency" className="label">Repeat</label>
          <select id="s-frequency" className="input" value={frequency} onChange={(e) => setFrequency(e.target.value as Frequency)}>
            {Object.entries(FREQUENCIES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </div>
        {frequency !== "on-change" && (
          <div className="grid grid-cols-2 gap-3">
            {frequency === "weekly" && (
              <div>
                <label htmlFor="s-weekday" className="label">Day</label>
                <select id="s-weekday" className="input" value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
                  {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                </select>
              </div>
            )}
            {frequency === "monthly" && (
              <div>
                <label htmlFor="s-monthday" className="label">Day of month</label>
                <select id="s-monthday" className="input" value={monthday} onChange={(e) => setMonthday(Number(e.target.value))}>
                  {Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              </div>
            )}
            <div>
              <label htmlFor="s-time" className="label">Time</label>
              <input id="s-time" type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
        )}
        <button type="submit" className="btn-primary w-full" disabled={!valid}>Create schedule</button>
        <p className="text-xs text-slate-500">Schedules run while Spendwise is open. A missed one runs the next time you open it.</p>
      </form>

      {schedules.length === 0 ? (
        <div className="card px-6 py-16 text-center text-sm text-slate-500">No schedules yet. Create one to keep a backup up to date without thinking about it.</div>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {schedules.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-5">
              <ServiceTile service={s.service} />
              <div className="min-w-0 flex-1 basis-48">
                <p className="break-words font-medium">{TEMPLATES[s.template].name} to {s.recipient ?? SERVICES[s.service].name}</p>
                <p className="text-sm text-slate-600">{describeTiming(s)}</p>
                <p className="text-xs text-slate-500">
                  {!s.enabled ? "Paused" : isStorageService(s.service) && !connections[s.service]
                    ? `${SERVICES[s.service].name} isn't connected, so this will fail`
                    : s.nextRunAt ? `Next run ${formatMoment(s.nextRunAt)}` : "Watching for changes"}
                  {s.lastRunAt && ` · Last run ${formatMoment(s.lastRunAt)}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => toggleSchedule(s.id)}>{s.enabled ? "Pause" : "Resume"}</button>
                <button className="btn-secondary" onClick={() => removeSchedule(s.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
