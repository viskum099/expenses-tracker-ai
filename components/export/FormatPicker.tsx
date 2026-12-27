import { FORMAT_LIST, FORMATS } from "@/lib/export/formats";
import type { ExportFormat } from "@/lib/export/types";

export default function FormatPicker({ value, onChange }: { value: ExportFormat; onChange: (f: ExportFormat) => void }) {
  return (
    <fieldset aria-describedby="export-format-hint">
      <legend className="label">Format</legend>
      <div className="grid grid-cols-3 gap-2">
        {FORMAT_LIST.map((f) => (
          <label key={f.id}
            className={`relative cursor-pointer rounded-lg border py-2.5 text-center text-sm font-semibold transition focus-within:ring-2 focus-within:ring-brand-500 ${value === f.id ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
            <input type="radio" name="export-format" value={f.id} checked={value === f.id} onChange={() => onChange(f.id)} className="sr-only" />
            {f.label}
          </label>
        ))}
      </div>
      <p id="export-format-hint" className="mt-1.5 text-xs text-slate-500">{FORMATS[value].description}</p>
    </fieldset>
  );
}
