import type { Category } from "../types";

export type TemplateId = "tax-report" | "monthly-summary" | "category-analysis" | "full-backup";
export type PeriodId = "all" | "this-month" | "last-month" | "this-year" | "last-year";
export type ColumnKind = "text" | "money" | "count" | "percent";

export interface ReportColumn {
  label: string;
  kind: ColumnKind;
}

export interface ReportRow {
  cells: (string | number)[];
  /** Subtotals and totals. */
  strong?: boolean;
}

/** A finished table: what gets previewed, delivered, kept in history and shared. */
export interface Report {
  title: string;
  period: string;
  columns: ReportColumn[];
  rows: ReportRow[];
  count: number;
  total: number;
  categories: { category: Category; total: number }[];
}

export type StorageServiceId = "google-sheets" | "google-drive" | "dropbox" | "onedrive";
export type ServiceId = "device" | "email" | StorageServiceId;

export interface Connection {
  folder: string;
  connectedAt: string;
  lastSyncedAt: string | null;
  /** Hash of each expense at the last sync, used to count what has changed since. */
  synced: Record<string, string>;
}

export interface ExportRequest {
  template: TemplateId;
  period: PeriodId;
  service: ServiceId;
  /** Email address, when the service is email. */
  recipient?: string;
}

export interface ExportRun extends ExportRequest {
  id: string;
  trigger: "manual" | "schedule";
  status: "running" | "done" | "failed";
  /** What a running export is doing, or why it failed. */
  message: string;
  progress: number;
  startedAt: string;
  filename: string;
  /** Dropped from old runs when browser storage fills up. */
  report: Report | null;
}

export type Frequency = "on-change" | "daily" | "weekly" | "monthly";

export interface Schedule extends ExportRequest {
  id: string;
  frequency: Frequency;
  /** HH:MM, local time. */
  time: string;
  /** 0 is Sunday. */
  weekday: number;
  /** 1 to 28, so every month has it. */
  monthday: number;
  enabled: boolean;
  /** Null for on-change schedules. */
  nextRunAt: string | null;
  lastRunAt: string | null;
}

export interface SharedLink {
  id: string;
  title: string;
  url: string;
  createdAt: string;
  expiresAt: string | null;
}

export interface CloudState {
  connections: Partial<Record<StorageServiceId, Connection>>;
  runs: ExportRun[];
  schedules: Schedule[];
  links: SharedLink[];
}
