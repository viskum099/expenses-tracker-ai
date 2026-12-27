"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useToast } from "@/components/Toast";
import { useExpenses } from "../ExpensesContext";
import { formatDate, generateId, toISO } from "../utils";
import { countChanges, fingerprint } from "./changes";
import { buildReport, downloadReport, reportFilename, TEMPLATES } from "./reports";
import { nextRun } from "./schedule";
import { isStorageService, SERVICES } from "./services";
import type { CloudState, ExportRequest, ExportRun, Schedule, SharedLink, StorageServiceId } from "./types";

const STORAGE_KEY = "expense-tracker:cloud:v1";
const EMPTY: CloudState = { connections: {}, runs: [], schedules: [], links: [] };
const MAX_RUNS = 50;
const STEP_MS = 900;
const SCHEDULE_CHECK_MS = 10_000;
/** Lets a burst of edits settle before an on-change export starts. */
const CHANGE_DELAY_MS = 3_000;
const INTERRUPTED_AFTER_MS = 30_000;

interface CloudContextValue extends CloudState {
  ready: boolean;
  startExport: (request: ExportRequest) => void;
  /** Expenses added, edited or deleted since a service last synced. Null if it never has. */
  pendingChanges: (service: StorageServiceId) => number | null;
  connect: (service: StorageServiceId, folder: string) => void;
  disconnect: (service: StorageServiceId) => void;
  addSchedule: (schedule: Omit<Schedule, "id" | "enabled" | "nextRunAt" | "lastRunAt">) => void;
  toggleSchedule: (id: string) => void;
  removeSchedule: (id: string) => void;
  addLink: (link: Omit<SharedLink, "id">) => void;
  removeLink: (id: string) => void;
}

const CloudContext = createContext<CloudContextValue | null>(null);

function parseState(raw: string | null): CloudState {
  if (!raw) return EMPTY;
  try {
    const saved = JSON.parse(raw) as Partial<CloudState> | null;
    const list = <T,>(value: T[] | undefined) => (Array.isArray(value) ? value : []);
    return {
      connections: saved?.connections ?? {},
      runs: list(saved?.runs),
      schedules: list(saved?.schedules),
      links: list(saved?.links),
    };
  } catch {
    return EMPTY;
  }
}

/** Reloading the page kills running exports, so ones left over from before are marked as failed. */
function failInterrupted(state: CloudState): CloudState {
  const cutoff = Date.now() - INTERRUPTED_AFTER_MS;
  return {
    ...state,
    runs: state.runs.map((r) =>
      r.status === "running" && Date.parse(r.startedAt) < cutoff ? { ...r, status: "failed", message: "Interrupted when the app was closed" } : r,
    ),
  };
}

function save(state: CloudState): void {
  // Reports are the bulk of the data. If storage is full, keep fewer of them.
  for (const keep of [MAX_RUNS, 10, 0]) {
    try {
      const runs = state.runs.map((r, i) => (i < keep ? r : { ...r, report: null }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, runs }));
      return;
    } catch {
      // Try again with fewer reports.
    }
  }
}

/** Delivery to services is simulated here. A real backend would replace startExport's timers. */
export function CloudProvider({ children }: { children: ReactNode }) {
  const { expenses, loading } = useExpenses();
  const toast = useToast();
  const [state, setState] = useState<CloudState>(EMPTY);
  const [ready, setReady] = useState(false);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  // Timers outlive renders, so they read the latest values from here.
  const latest = useRef({ expenses, state });
  latest.current = { expenses, state };

  useEffect(() => {
    setState(failInterrupted(parseState(localStorage.getItem(STORAGE_KEY))));
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && setState(parseState(e.newValue));
    const pending = timers.current;
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      pending.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => { if (ready) save(state); }, [state, ready]);

  const patchRun = useCallback((id: string, patch: Partial<ExportRun>) => {
    setState((s) => ({ ...s, runs: s.runs.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  }, []);

  const start = useCallback((request: ExportRequest, trigger: ExportRun["trigger"]) => {
    const { service, template, period, recipient } = request;
    const { name, steps } = SERVICES[service];
    const snapshot = latest.current.expenses;
    const report = buildReport(snapshot, template, period);
    const id = generateId();
    const run: ExportRun = {
      id, service, template, period, recipient, trigger, report,
      status: "running",
      message: steps[0],
      progress: 0,
      startedAt: new Date().toISOString(),
      filename: reportFilename(report ?? { title: TEMPLATES[template].name, period }),
    };
    setState((s) => ({ ...s, runs: [run, ...s.runs].slice(0, MAX_RUNS) }));

    const fail = (message: string) => {
      patchRun(id, { status: "failed", message });
      toast({ kind: "error", message: `${TEMPLATES[template].name} to ${name} failed: ${message}` });
    };
    const finish = () => {
      if (!report) return fail("There are no expenses in this period");
      if (isStorageService(service)) {
        if (!latest.current.state.connections[service]) return fail(`${name} isn't connected`);
        setState((s) => {
          const connection = s.connections[service];
          if (!connection) return s;
          const synced = { ...connection, lastSyncedAt: new Date().toISOString(), synced: fingerprint(snapshot) };
          return { ...s, connections: { ...s.connections, [service]: synced } };
        });
      }
      if (service === "device") downloadReport(report);
      patchRun(id, { status: "done", message: "", progress: 100 });
      toast({ kind: "success", message: service === "device" ? `${run.filename} downloaded.` : `${report.title} sent to ${recipient ?? name} (simulated).` });
    };
    const step = (index: number) => {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        if (index === steps.length) return finish();
        patchRun(id, { message: steps[index], progress: Math.round((index / steps.length) * 100) });
        step(index + 1);
      }, STEP_MS);
      timers.current.add(timer);
    };
    step(1);
  }, [patchRun, toast]);

  // Timed schedules. One that came due while the app was closed runs once when it reopens.
  useEffect(() => {
    if (!ready || loading) return;
    const check = () => {
      const now = new Date();
      const due = latest.current.state.schedules.filter((s) => s.enabled && s.nextRunAt && new Date(s.nextRunAt) <= now);
      if (due.length === 0) return;
      const ids = new Set(due.map((s) => s.id));
      setState((s) => ({
        ...s,
        schedules: s.schedules.map((x) =>
          ids.has(x.id) ? { ...x, lastRunAt: now.toISOString(), nextRunAt: nextRun(x, now)?.toISOString() ?? null } : x,
        ),
      }));
      due.forEach((s) => start(s, "schedule"));
    };
    check();
    const interval = setInterval(check, SCHEDULE_CHECK_MS);
    return () => clearInterval(interval);
  }, [ready, loading, start]);

  // On-change schedules.
  const current = useMemo(() => fingerprint(expenses), [expenses]);
  const seen = useRef<Record<string, string> | null>(null);
  useEffect(() => {
    if (!ready || loading) return;
    if (!seen.current) { seen.current = current; return; }
    if (countChanges(seen.current, current) === 0) return;
    const timer = setTimeout(() => {
      seen.current = current;
      const due = latest.current.state.schedules.filter((s) => s.enabled && s.frequency === "on-change");
      if (due.length === 0) return;
      const now = new Date().toISOString();
      setState((s) => ({ ...s, schedules: s.schedules.map((x) => (due.some((d) => d.id === x.id) ? { ...x, lastRunAt: now } : x)) }));
      due.forEach((s) => start(s, "schedule"));
    }, CHANGE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [current, ready, loading, start]);

  const value = useMemo<CloudContextValue>(() => ({
    ...state,
    ready: ready && !loading,
    startExport: (request) => start(request, "manual"),
    pendingChanges: (service) => {
      const connection = state.connections[service];
      return connection?.lastSyncedAt ? countChanges(connection.synced, current) : null;
    },
    connect: (service, folder) =>
      setState((s) => ({
        ...s,
        connections: { ...s.connections, [service]: { folder, connectedAt: new Date().toISOString(), lastSyncedAt: null, synced: {} } },
      })),
    disconnect: (service) =>
      setState((s) => {
        const { [service]: _removed, ...connections } = s.connections;
        return { ...s, connections };
      }),
    addSchedule: (schedule) =>
      setState((s) => ({
        ...s,
        schedules: [...s.schedules, { ...schedule, id: generateId(), enabled: true, lastRunAt: null, nextRunAt: nextRun(schedule)?.toISOString() ?? null }],
      })),
    toggleSchedule: (id) =>
      setState((s) => ({
        ...s,
        // Resuming plans the next run from now, so a long pause doesn't trigger a catch-up.
        schedules: s.schedules.map((x) => (x.id === id ? { ...x, enabled: !x.enabled, nextRunAt: nextRun(x)?.toISOString() ?? null } : x)),
      })),
    removeSchedule: (id) => setState((s) => ({ ...s, schedules: s.schedules.filter((x) => x.id !== id) })),
    addLink: (link) => setState((s) => ({ ...s, links: [{ ...link, id: generateId() }, ...s.links] })),
    removeLink: (id) => setState((s) => ({ ...s, links: s.links.filter((x) => x.id !== id) })),
  }), [state, ready, loading, start, current]);

  return <CloudContext.Provider value={value}>{children}</CloudContext.Provider>;
}

export function useCloud() {
  const ctx = useContext(CloudContext);
  if (!ctx) throw new Error("useCloud must be used inside CloudProvider");
  return ctx;
}

/** "Today, 9:00 AM" or "Dec 24, 2026, 9:00 AM". */
export function formatMoment(iso: string): string {
  const d = new Date(iso);
  const day = toISO(d) === toISO(new Date()) ? "Today" : formatDate(toISO(d));
  return `${day}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}
