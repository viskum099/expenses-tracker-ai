"use client";

import Link from "next/link";
import { useCloud } from "@/lib/cloud/CloudContext";
import { SERVICES } from "@/lib/cloud/services";

/** Follows the user around the app while exports run in the background. */
export default function ActivityIndicator() {
  const running = useCloud().runs.filter((r) => r.status === "running");
  if (running.length === 0) return null;
  const label = running.length === 1 ? `${running[0].message}: ${SERVICES[running[0].service].name}` : `${running.length} exports running`;
  return (
    <Link href="/exports" className="fixed bottom-4 left-4 z-40 flex animate-slide-in items-center gap-3 rounded-full bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg">
      <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      {label}
    </Link>
  );
}
