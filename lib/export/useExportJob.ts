import { useCallback, useEffect, useRef, useState } from "react";
import { downloadBlob } from "./download";
import { FORMATS } from "./formats";
import type { ExportDataset, ExportFormat } from "./types";

export type ExportJob =
  | { status: "idle" }
  | { status: "running"; filename: string }
  | { status: "done"; filename: string; count: number }
  | { status: "error"; message: string };

/** Keeps the progress state on screen long enough to be read. */
const MIN_DURATION_MS = 500;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Runs one export at a time. Unmounting or calling reset() abandons a run before it downloads. */
export function useExportJob() {
  const [job, setJob] = useState<ExportJob>({ status: "idle" });
  const currentRun = useRef(0);

  const reset = useCallback(() => {
    currentRun.current++;
    setJob({ status: "idle" });
  }, []);

  useEffect(() => () => { currentRun.current++; }, []);

  const run = useCallback(async (dataset: ExportDataset, format: ExportFormat, filename: string) => {
    const id = ++currentRun.current;
    const minimum = wait(MIN_DURATION_MS);
    setJob({ status: "running", filename });
    try {
      await wait(30); // let the loading state paint before the synchronous work starts
      const blob = await FORMATS[format].serialize(dataset);
      await minimum;
      if (id !== currentRun.current) return;
      downloadBlob(blob, filename);
      setJob({ status: "done", filename, count: dataset.records.length });
    } catch (error) {
      if (id !== currentRun.current) return;
      console.error("Export failed", error);
      setJob({ status: "error", message: "The file couldn't be created. Please try again." });
    }
  }, []);

  return { job, run, reset };
}
