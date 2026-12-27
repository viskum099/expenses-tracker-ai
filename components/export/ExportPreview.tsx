import { useState } from "react";
import { SORT_LABELS } from "@/lib/export/query";
import type { ExportDataset, ExportSort } from "@/lib/export/types";
import { CATEGORY_STYLES } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";

const PAGE_SIZE = 50;

interface Props {
  dataset: ExportDataset;
  /** Why there is nothing to preview. */
  emptyMessage: string;
  onSortChange: (sort: ExportSort) => void;
}

export default function ExportPreview({ dataset, emptyMessage, onSortChange }: Props) {
  const { records, summary, query } = dataset;
  const [visible, setVisible] = useState(PAGE_SIZE);
  const remaining = records.length - visible;

  const figures = [
    ["Records", summary.count.toLocaleString("en-US")],
    ["Total", formatCurrency(summary.total)],
    ["Dates", summary.firstDate && summary.lastDate ? `${formatDate(summary.firstDate)} – ${formatDate(summary.lastDate)}` : "None"],
  ];

  return (
    <section aria-label="Export preview" className="flex min-w-0 shrink-0 flex-col gap-4 p-5 md:min-h-0 md:flex-1 md:shrink md:p-6">
      <dl aria-live="polite" className="flex flex-wrap gap-x-8 gap-y-2">
        {figures.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-semibold tabular-nums text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-slate-700">Preview</h3>
        <label className="flex items-center gap-2 text-xs text-slate-500">
          Sort
          <select className="input w-auto py-1 text-xs" value={query.sort} onChange={(e) => onSortChange(e.target.value as ExportSort)}>
            {Object.entries(SORT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      {records.length === 0 ? (
        <div className="grid min-h-48 flex-1 place-items-center rounded-xl border border-dashed border-slate-300 px-6 text-center text-sm text-slate-500">
          {emptyMessage}
        </div>
      ) : (
        <div tabIndex={0} role="region" aria-label="Records to export" className="max-h-80 overflow-auto rounded-xl border border-slate-200 md:max-h-none md:min-h-0 md:flex-1">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-slate-100 text-xs text-slate-600">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Date</th>
                <th scope="col" className="px-3 py-2 font-medium">Category</th>
                <th scope="col" className="px-3 py-2 font-medium">Description</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.slice(0, visible).map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap px-3 py-2 tabular-nums text-slate-600">{e.date}</td>
                  <td className="px-3 py-2"><span className={`rounded px-1.5 py-0.5 text-xs ${CATEGORY_STYLES[e.category].badge}`}>{e.category}</span></td>
                  <td className="min-w-32 break-words px-3 py-2 text-slate-900">{e.description}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums">{formatCurrency(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {remaining > 0 && (
            <button type="button" onClick={() => setVisible((v) => v + PAGE_SIZE)}
              className="w-full border-t border-slate-100 py-2.5 text-xs font-medium text-brand-600 hover:bg-slate-50">
              Show {Math.min(PAGE_SIZE, remaining)} more ({remaining} not shown, all will be exported)
            </button>
          )}
        </div>
      )}
    </section>
  );
}
