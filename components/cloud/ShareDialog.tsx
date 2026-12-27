"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { useCloud } from "@/lib/cloud/CloudContext";
import { encodeShare } from "@/lib/cloud/share";
import type { Report, SharedLink } from "@/lib/cloud/types";

/** Denser codes than this are hard for phone cameras to read. */
const MAX_QR_LENGTH = 1500;
const EXPIRY_DAYS = [7, 30, 0];

/** The link itself, with copy button and QR code. Also used for links created earlier. */
export function LinkDetails({ url }: { url: string }) {
  const toast = useToast();
  const [qr, setQr] = useState<string | null>(null);
  const fits = url.length <= MAX_QR_LENGTH;
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);

  useEffect(() => {
    if (!fits) return;
    let active = true;
    import("qrcode")
      .then((lib) => lib.toDataURL(url, { errorCorrectionLevel: "L", margin: 2, width: 480 }))
      .then((image) => { if (active) setQr(image); })
      .catch(() => {});
    return () => { active = false; };
  }, [url, fits]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ kind: "success", message: "Link copied." });
    } catch {
      toast({ kind: "error", message: "Couldn't copy. Select the link and copy it yourself." });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input readOnly aria-label="Share link" value={url} onFocus={(e) => e.target.select()} className="input" />
        <button className="btn-primary shrink-0" onClick={copy}>Copy</button>
      </div>
      {fits ? (
        // eslint-disable-next-line @next/next/no-img-element
        qr && <img src={qr} alt="QR code for the share link" className="mx-auto h-60 w-60" />
      ) : (
        <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-600">This report is too long for a QR code. Monthly Summary and Category Analysis are short enough.</p>
      )}
      <a href={url} target="_blank" rel="noreferrer" className="block text-center text-sm font-medium text-brand-600 hover:underline">Open shared page</a>
      {local && <p className="text-xs text-slate-500">The app is running on localhost, so this link only opens on this computer.</p>}
    </div>
  );
}

export default function ShareDialog({ report, onClose }: { report: Report; onClose: () => void }) {
  const { addLink } = useCloud();
  const [days, setDays] = useState(30);
  const [link, setLink] = useState<Omit<SharedLink, "id"> | null>(null);
  const [error, setError] = useState(false);

  const create = async () => {
    setError(false);
    try {
      const createdAt = new Date().toISOString();
      const expiresAt = days ? new Date(Date.now() + days * 86_400_000).toISOString() : null;
      const token = await encodeShare({ report, createdAt, expiresAt });
      const created = { title: `${report.title}, ${report.period}`, url: `${window.location.origin}/shared#${token}`, createdAt, expiresAt };
      addLink(created);
      setLink(created);
    } catch {
      setError(true);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Share ${report.title}`}>
      {link ? (
        <LinkDetails url={link.url} />
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Anyone with the link can read this {report.period} report. It keeps today&apos;s figures and can&apos;t be taken back once sent.
          </p>
          <div>
            <label htmlFor="share-expiry" className="label">Stop showing the report</label>
            <select id="share-expiry" className="input" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {EXPIRY_DAYS.map((d) => <option key={d} value={d}>{d ? `After ${d} days` : "Never"}</option>)}
            </select>
          </div>
          {error && <p role="alert" className="text-sm text-rose-600">The link couldn&apos;t be created. Try a current version of your browser.</p>}
          <div className="flex justify-end gap-2">
            <button className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary" onClick={create}>Create link</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
