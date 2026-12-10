import {
  fillTemplate,
  formatShortDay,
  shiftDay,
  waitingTime,
  zonedDay,
} from "@/lib/format";

import type { WorkloadRow } from "../schemas/team-workload-schema";
import type { TeamWorkloadWords } from "./team-workload-words";

const HOUR = 60;
const DAY = 24 * HOUR;

type Withheld = { action: string; reason: string };

export function waitText(
  words: TeamWorkloadWords,
  since: string,
  now: number,
): string {
  const { unit, count } = waitingTime(since, now);
  return fillTemplate(words.wait[unit], { count });
}

export function minutesText(words: TeamWorkloadWords, minutes: number | null) {
  if (minutes === null) return words.dash;
  if (minutes < HOUR) {
    return fillTemplate(words.wait.minutes, { count: Math.max(1, minutes) });
  }
  if (minutes < DAY) {
    return fillTemplate(words.wait.hours, {
      count: Math.floor(minutes / HOUR),
    });
  }
  return fillTemplate(words.wait.days, { count: Math.floor(minutes / DAY) });
}

export function dataDay(checkedAt: string, zone: string): string {
  return formatShortDay(shiftDay(zonedDay(checkedAt, zone), -1));
}

export function reasonFor(
  withheld: readonly Withheld[],
  action: string,
): string | undefined {
  return withheld.find((item) => item.action === action)?.reason;
}

export const personName = (row: WorkloadRow, words: TeamWorkloadWords) =>
  row.person?.name ?? words.unassigned;

export const queueKey = (row: WorkloadRow) => row.person?.id ?? "unassigned";
// H2's small formatters (H2 §6): a wait in E7's units, a turnaround in minutes, the data day of the partial banner, and an action's reason.
