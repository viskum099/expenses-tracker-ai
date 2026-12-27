"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { formatMoment, useCloud } from "@/lib/cloud/CloudContext";
import type { SharedLink } from "@/lib/cloud/types";
import { LinkDetails } from "./ShareDialog";

export default function LinksPanel() {
  const { links, removeLink } = useCloud();
  const [open, setOpen] = useState<SharedLink | null>(null);

  if (links.length === 0) return <div className="card px-6 py-16 text-center text-sm text-slate-500">No shared links yet. Use “Share link” on any report to create one.</div>;
  return (
    <>
      <ul className="card divide-y divide-slate-100">
        {links.map((l) => {
          const expired = l.expiresAt !== null && new Date(l.expiresAt) < new Date();
          return (
            <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-5">
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-medium">{l.title}</p>
                <p className="text-sm text-slate-500">
                  Created {formatMoment(l.createdAt)} · {expired ? "Expired" : l.expiresAt ? `Expires ${formatMoment(l.expiresAt)}` : "Never expires"}
                </p>
              </div>
              <div className="flex gap-2">
                {!expired && <button className="btn-secondary" onClick={() => setOpen(l)}>Link and QR code</button>}
                <button className="btn-secondary" onClick={() => removeLink(l.id)}>Remove</button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Removing a link only takes it off this list. Anyone who already has it can still open it until it expires.</p>
      {open && <Modal open onClose={() => setOpen(null)} title={open.title}><LinkDetails url={open.url} /></Modal>}
    </>
  );
}
