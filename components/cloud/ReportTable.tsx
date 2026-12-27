import type { ColumnKind, Report } from "@/lib/cloud/types";
import { formatCurrency } from "@/lib/utils";

function format(value: string | number, kind: ColumnKind): string {
  if (typeof value === "string") return value;
  if (kind === "money") return formatCurrency(value);
  if (kind === "percent") return `${value}%`;
  return value.toLocaleString("en-US");
}

interface Props {
  report: Report;
  /** Shows row numbers and column letters, as in Google Sheets. */
  spreadsheet?: boolean;
  maxRows?: number;
}

export default function ReportTable({ report, spreadsheet = false, maxRows = Infinity }: Props) {
  const { columns } = report;
  const rows = report.rows.slice(0, maxRows);
  const hidden = report.rows.length - rows.length;
  const line = spreadsheet ? "border border-slate-200" : "";
  const gutter = "border border-slate-200 bg-slate-100 px-2 text-center text-xs font-normal text-slate-500";
  const align = (kind: ColumnKind) => (kind === "text" ? "text-left" : "text-right tabular-nums");
  return (
    <div>
      <div tabIndex={0} role="region" aria-label={`${report.title} table`} className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            {spreadsheet && (
              <tr aria-hidden>
                <td className={gutter} />
                {columns.map((c, i) => <td key={c.label} className={gutter}>{String.fromCharCode(65 + i)}</td>)}
              </tr>
            )}
            <tr className={spreadsheet ? "" : "border-b border-slate-300"}>
              {spreadsheet && <td aria-hidden className={gutter}>1</td>}
              {columns.map((c) => <th key={c.label} scope="col" className={`whitespace-nowrap px-3 py-2 font-medium text-slate-600 ${align(c.kind)} ${line}`}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className={`${row.strong ? "bg-slate-50 font-semibold" : ""} ${spreadsheet ? "" : "border-b border-slate-100"}`}>
                {spreadsheet && <td aria-hidden className={gutter}>{i + 2}</td>}
                {row.cells.map((v, j) => <td key={j} className={`max-w-64 truncate whitespace-nowrap px-3 py-1.5 ${align(columns[j].kind)} ${line}`}>{format(v, columns[j].kind)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hidden > 0 && <p className="px-3 py-2 text-xs text-slate-500">{hidden} more {hidden === 1 ? "row" : "rows"} in the full report</p>}
    </div>
  );
}
