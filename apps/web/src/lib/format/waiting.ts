const MINUTE_MS = 60 * 1000;
const HOUR_MINUTES = 60;
const DAY_MINUTES = 24 * HOUR_MINUTES;

export type WaitingUnit = "minutes" | "hours" | "days";

export interface WaitingTime {
  unit: WaitingUnit;
  count: number;
  iso: string;
}

export function waitingTime(since: string | number, now: number): WaitingTime {
  const start = typeof since === "number" ? since : Date.parse(since);
  const minutes = Math.max(1, Math.floor((now - start) / MINUTE_MS));
  if (minutes < HOUR_MINUTES) {
    return { unit: "minutes", count: minutes, iso: `PT${minutes}M` };
  }
  if (minutes < DAY_MINUTES) {
    const hours = Math.floor(minutes / HOUR_MINUTES);
    return { unit: "hours", count: hours, iso: `PT${hours}H` };
  }
  const days = Math.floor(minutes / DAY_MINUTES);
  return { unit: "days", count: days, iso: `P${days}D` };
}
// How long something has waited (E7 §6): minutes under an hour (at least 1), whole hours under a day, else days, as an ISO duration.
