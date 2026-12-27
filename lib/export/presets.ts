import { toISO } from "../utils";

export interface DatePreset {
  label: string;
  from: string;
  to: string;
}

export function getDatePresets(now = new Date()): DatePreset[] {
  const y = now.getFullYear();
  const m = now.getMonth();
  const today = toISO(now);
  return [
    { label: "All time", from: "", to: "" },
    { label: "This month", from: toISO(new Date(y, m, 1)), to: today },
    { label: "Last month", from: toISO(new Date(y, m - 1, 1)), to: toISO(new Date(y, m, 0)) },
    { label: "Last 90 days", from: toISO(new Date(y, m, now.getDate() - 89)), to: today },
    { label: "This year", from: `${y}-01-01`, to: today },
  ];
}
