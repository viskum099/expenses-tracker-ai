"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import { useCloud } from "@/lib/cloud/CloudContext";
import { SERVICES } from "@/lib/cloud/services";
import type { StorageServiceId } from "@/lib/cloud/types";
import ServiceTile from "./ServiceTile";

const FOLDERS = ["Spendwise exports", "Finance", "Shared with accountant"];

export default function ConnectDialog({ service, onClose }: { service: StorageServiceId; onClose: () => void }) {
  const { connect } = useCloud();
  const [folder, setFolder] = useState(FOLDERS[0]);
  const [connecting, setConnecting] = useState(false);
  const { name } = SERVICES[service];

  useEffect(() => {
    if (!connecting) return;
    const timer = setTimeout(() => { connect(service, folder); onClose(); }, 1200);
    return () => clearTimeout(timer);
    // Only the click that starts connecting should start the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connecting]);

  return (
    <Modal open onClose={onClose} title={`Connect ${name}`}>
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <ServiceTile service={service} />
          <p className="text-sm text-slate-600">This is a simulated connection. No account is used and nothing is sent to {name}.</p>
        </div>
        <div>
          <p className="label">Spendwise would be able to</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>Create {service === "google-sheets" ? "spreadsheets" : "files"} in the folder you choose</li>
            <li>Update {service === "google-sheets" ? "spreadsheets" : "files"} it created</li>
          </ul>
        </div>
        <div>
          <label htmlFor="connect-folder" className="label">Folder</label>
          <select id="connect-folder" className="input" value={folder} disabled={connecting} onChange={(e) => setFolder(e.target.value)}>
            {FOLDERS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={connecting} onClick={() => setConnecting(true)}>{connecting ? "Connecting…" : "Connect"}</button>
        </div>
      </div>
    </Modal>
  );
}
