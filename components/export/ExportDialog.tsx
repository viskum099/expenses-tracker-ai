"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { suggestBasename, toFilename, validateBasename } from "@/lib/export/filename";
import { FORMATS } from "@/lib/export/formats";
import { hasUnsupportedPdfText } from "@/lib/export/formats/pdfText";
import { buildDataset, isRangeInvalid } from "@/lib/export/query";
import type { ExportFormat, ExportQuery } from "@/lib/export/types";
import { useExportJob } from "@/lib/export/useExportJob";
import { CATEGORIES, type Expense, type ExpenseFilters } from "@/lib/types";
import ExportPreview from "./ExportPreview";
import FormatPicker from "./FormatPicker";
import ScopeFilters from "./ScopeFilters";

interface Props {
  expenses: Expense[];
  /** The page's filters, used as the starting point. */
  initialFilters: ExpenseFilters;
  onClose: () => void;
}

const plural = (n: number) => `${n.toLocaleString("en-US")} record${n === 1 ? "" : "s"}`;

/** Mount to open. Calls onClose once the dialog has closed. */
export default function ExportDialog({ expenses, initialFilters, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { job, run, reset } = useExportJob();
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [customName, setCustomName] = useState<string | null>(null);
  const [query, setQuery] = useState<ExportQuery>(() => ({
    from: initialFilters.from,
    to: initialFilters.to,
    categories: initialFilters.category === "All" ? [...CATEGORIES] : [initialFilters.category],
    search: initialFilters.search,
    sort: "date-desc",
  }));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLInputElement>("input[type=radio]:checked")?.focus();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const dataset = useMemo(() => buildDataset(expenses, query), [expenses, query]);
  const count = dataset.records.length;
  const rangeInvalid = isRangeInvalid(query);
  const basename = customName ?? suggestBasename(query);
  const nameError = validateBasename(basename, format);
  const running = job.status === "running";
  const lossyPdf = useMemo(
    () => format === "pdf" && dataset.records.some((e) => hasUnsupportedPdfText(e.description)),
    [format, dataset],
  );

  // A finished or failed result no longer describes the export once an option changes.
  const updateQuery = (patch: Partial<ExportQuery>) => { reset(); setQuery((q) => ({ ...q, ...patch })); };
  const updateFormat = (next: ExportFormat) => { reset(); setFormat(next); };
  const updateName = (next: string | null) => { reset(); setCustomName(next); };

  const close = () => dialogRef.current?.close();
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (running || nameError || rangeInvalid || count === 0) return;
    run({ ...dataset, generatedAt: new Date() }, format, toFilename(basename, format));
  };

  const emptyMessage = rangeInvalid
    ? "Fix the date range to see a preview."
    : query.categories.length === 0
      ? "Select at least one category to export."
      : "No expenses match these options.";

  return (
    <dialog ref={dialogRef} aria-labelledby="export-title" onClose={onClose}
      onMouseDown={(e) => { if (e.target === e.currentTarget && !running) close(); }}
      className="m-auto h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-slate-900 backdrop:bg-slate-900/50 md:h-[44rem] md:max-h-[calc(100dvh-2rem)] md:max-w-5xl md:rounded-2xl">
      <form onSubmit={handleSubmit} noValidate className="flex h-full flex-col overflow-hidden bg-white md:rounded-2xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4 md:px-6">
          <h2 id="export-title" className="text-lg font-semibold">Export expenses</h2>
          <button type="button" aria-label="Close" onClick={close} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100">✕</button>
        </header>

        <fieldset disabled={running} aria-busy={running}
          className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto transition-opacity md:flex-row md:overflow-hidden ${running ? "opacity-60" : ""}`}>
          <div className="shrink-0 space-y-5 border-b border-slate-200 bg-slate-50 p-5 md:w-80 md:overflow-y-auto md:border-b-0 md:border-r">
            <FormatPicker value={format} onChange={updateFormat} />
            <div>
              <label htmlFor="export-name" className="label">File name</label>
              <div className="flex items-center gap-2">
                <input id="export-name" autoComplete="off" spellCheck={false} value={basename} onChange={(e) => updateName(e.target.value)}
                  aria-invalid={!!nameError} aria-describedby={nameError ? "export-name-error" : undefined}
                  className={`input ${nameError ? "input-error" : ""}`} />
                <span className="text-sm text-slate-500">.{format}</span>
              </div>
              {nameError && <p id="export-name-error" role="alert" className="mt-1 text-xs text-rose-600">{nameError}</p>}
              {customName !== null && (
                <button type="button" className="mt-1 text-xs font-medium text-brand-600 hover:underline" onClick={() => updateName(null)}>Use suggested name</button>
              )}
            </div>
            <ScopeFilters expenses={expenses} query={query} onChange={updateQuery} />
          </div>
          <ExportPreview dataset={dataset} emptyMessage={emptyMessage} onSortChange={(sort) => updateQuery({ sort })} />
        </fieldset>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-4 md:px-6">
          <div role="status" className="min-w-0 flex-1 basis-60 break-words text-sm text-slate-600">
            {job.status === "running" && `Creating ${job.filename}…`}
            {job.status === "done" && <span className="text-emerald-700">✓ Exported {plural(job.count)} to {job.filename}</span>}
            {job.status === "error" && <span className="text-rose-600">{job.message}</span>}
            {job.status === "idle" && lossyPdf && (
              <span className="text-amber-800">Emoji and non-Latin letters show as “?” in PDFs. CSV and JSON keep them.</span>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={close}>{job.status === "done" ? "Done" : "Cancel"}</button>
            <button type="submit" className="btn-primary" disabled={running || !!nameError || rangeInvalid || count === 0}>
              {running && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {running ? "Exporting…" : `Export ${plural(count)} as ${FORMATS[format].label}`}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
