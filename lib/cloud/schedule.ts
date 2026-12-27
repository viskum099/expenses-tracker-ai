import type { Schedule } from "./types";

type Timing = Pick<Schedule, "frequency" | "time" | "weekday" | "monthday">;

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The first run strictly after the given moment. Null for on-change schedules. */
export function nextRun({ frequency, time, weekday, monthday }: Timing, after = new Date()): Date | null {
  if (frequency === "on-change") return null;
  const [hours, minutes] = time.split(":").map(Number);
  const [y, m, d] = [after.getFullYear(), after.getMonth(), after.getDate()];
  if (frequency === "monthly") {
    const run = new Date(y, m, monthday, hours, minutes);
    return run > after ? run : new Date(y, m + 1, monthday, hours, minutes);
  }
  const offset = frequency === "weekly" ? (weekday - after.getDay() + 7) % 7 : 0;
  const run = new Date(y, m, d + offset, hours, minutes);
  return run > after ? run : new Date(y, m, d + offset + (frequency === "weekly" ? 7 : 1), hours, minutes);
}

export function describeTiming({ frequency, time, weekday, monthday }: Timing): string {
  if (frequency === "on-change") return "Whenever expenses change";
  const [h, m] = time.split(":").map(Number);
  const at = new Date(2000, 0, 1, h, m).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (frequency === "daily") return `Every day at ${at}`;
  if (frequency === "weekly") return `Every ${WEEKDAYS[weekday]} at ${at}`;
  return `Monthly on day ${monthday} at ${at}`;
}
