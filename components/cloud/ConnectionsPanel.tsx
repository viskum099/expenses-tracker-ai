"use client";

import { useState } from "react";
import { formatMoment, useCloud } from "@/lib/cloud/CloudContext";
import { SERVICES, STORAGE_SERVICES } from "@/lib/cloud/services";
import type { StorageServiceId } from "@/lib/cloud/types";
import ConnectDialog from "./ConnectDialog";
import ServiceTile from "./ServiceTile";

export default function ConnectionsPanel() {
  const { connections, runs, pendingChanges, startExport, disconnect } = useCloud();
  const [connecting, setConnecting] = useState<StorageServiceId | null>(null);

  const syncStatus = (id: StorageServiceId): { text: string; dot: string } => {
    if (!connections[id]) return { text: "Not connected", dot: "bg-slate-300" };
    const last = runs.find((r) => r.service === id);
    if (last?.status === "running") return { text: `${last.message}…`, dot: "animate-pulse bg-brand-500" };
    const changes = pendingChanges(id);
    if (changes === null) return { text: "Connected, not synced yet", dot: "bg-amber-500" };
    if (changes > 0) return { text: `${changes} change${changes === 1 ? "" : "s"} since last sync`, dot: "bg-amber-500" };
    return { text: "Up to date", dot: "bg-emerald-500" };
  };

  return (
    <>
      <ul className="card divide-y divide-slate-100">
        {STORAGE_SERVICES.map((id) => {
          const connection = connections[id];
          const status = syncStatus(id);
          const busy = runs.some((r) => r.service === id && r.status === "running");
          return (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-5">
              <ServiceTile service={id} />
              <div className="min-w-0 flex-1 basis-48">
                <p className="font-medium">{SERVICES[id].name}</p>
                <p className="flex items-center gap-2 text-sm text-slate-600">
                  <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${status.dot}`} />{status.text}
                </p>
                {connection && (
                  <p className="text-xs text-slate-500">“{connection.folder}”{connection.lastSyncedAt && `, last synced ${formatMoment(connection.lastSyncedAt)}`}</p>
                )}
              </div>
              {connection ? (
                <div className="flex gap-2">
                  <button className="btn-secondary" disabled={busy} onClick={() => startExport({ template: "full-backup", period: "all", service: id })}>Back up now</button>
                  <button className="btn-secondary" disabled={busy} onClick={() => disconnect(id)}>Disconnect</button>
                </div>
              ) : (
                <button className="btn-primary" onClick={() => setConnecting(id)}>Connect</button>
              )}
            </li>
          );
        })}
      </ul>
      {connecting && <ConnectDialog service={connecting} onClose={() => setConnecting(null)} />}
    </>
  );
}
