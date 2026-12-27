"use client";

import { useEffect, useState } from "react";
import ReportTable from "@/components/cloud/ReportTable";
import Skeleton from "@/components/Skeleton";
import { formatMoment } from "@/lib/cloud/CloudContext";
import { downloadReport } from "@/lib/cloud/reports";
import { decodeShare, type SharedReport } from "@/lib/cloud/share";
import { CATEGORY_STYLES } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

/** What people see when they open a share link. Everything shown comes from the link itself. */
export default function SharedPage() {
  const [shared, setShared] = useState<SharedReport | null | "loading">("loading");

  useEffect(() => {
    let active = true;
    const read = async () => {
      const result = await decodeShare(window.location.hash.slice(1));
      if (active) setShared(result);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => { active = false; window.removeEventListener("hashchange", read); };
  }, []);

  if (shared === "loading") return <Skeleton className="h-96" />;
  const expired = shared?.expiresAt && new Date(shared.expiresAt) < new Date();
  if (!shared || expired) {
    return (
      <div className="card px-6 py-20 text-center">
        <h1 className="text-lg font-semibold">{expired ? "This link has expired" : "This link doesn't work"}</h1>
        <p className="mt-1 text-sm text-slate-500">{expired ? "Ask the person who shared it for a new one." : "It may be incomplete. Copy the whole link and try again."}</p>
      </div>
    );
  }

  const { report } = shared;
  const largest = report.categories[0]?.total || 1;
  return (
    <article className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{report.title}</h1>
          <p className="text-sm text-slate-500">{report.period}. Shared from Spendwise {formatMoment(shared.createdAt)}.</p>
        </div>
        <button className="btn-secondary" onClick={() => downloadReport(report)}>Download CSV</button>
      </header>
      <div className="grid gap-8 md:grid-cols-[14rem_minmax(0,1fr)]">
        <div>
          <p className="text-3xl font-semibold tabular-nums">{formatCurrency(report.total)}</p>
          <p className="text-sm text-slate-500">across {report.count} expense{report.count === 1 ? "" : "s"}</p>
        </div>
        <ul className="space-y-2">
          {report.categories.map(({ category, total }) => (
            <li key={category} className="grid grid-cols-[7rem_minmax(0,1fr)_6rem] items-center gap-3 text-sm">
              <span>{category}</span>
              <span className="h-2.5 rounded-full" style={{ width: `${Math.max((total / largest) * 100, 1)}%`, background: CATEGORY_STYLES[category].color }} />
              <span className="text-right tabular-nums">{formatCurrency(total)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="card overflow-hidden"><ReportTable report={report} /></div>
    </article>
  );
}
