import * as z from "@/lib/zod";

import { zonedInstant } from "../lib/changes-instant";
import type { ChangeCreate } from "./changes-schema";

export const SUMMARY_MAX = 200;
export const ROLLBACK_MAX = 2000;
export const REFERENCE_MAX = 60;
export const WINDOW_MIN = 1;
export const WINDOW_MAX = 30;
export const WINDOW_DEFAULT = "3";

export const registerValuesSchema = z.object({
  summary: z.string(),
  cells: z.array(z.object({ id: z.int(), name: z.string() })),
  date: z.string(),
  time: z.string(),
  window: z.string(),
  rollback: z.string(),
  reference: z.string(),
  kpi: z.string(),
});

export type RegisterValues = z.infer<typeof registerValuesSchema>;

export type RegisterField = keyof RegisterValues;

export const REGISTER_FIELDS: readonly RegisterField[] = [
  "summary",
  "cells",
  "date",
  "time",
  "window",
  "rollback",
  "reference",
  "kpi",
];

export function registerDefaults(day: string, time: string): RegisterValues {
  return {
    summary: "",
    cells: [],
    date: day,
    time,
    window: WINDOW_DEFAULT,
    rollback: "",
    reference: "",
    kpi: "",
  };
}

const orNull = (value: string) => value.trim() || null;

export function toChangeCreate(
  values: RegisterValues,
  zone: string,
  now: number,
): ChangeCreate {
  const at = zonedInstant(values.date, values.time, zone) ?? now;
  const when = new Date(at).toISOString().replace(".000Z", "Z");
  const done = at <= now;
  return {
    summary: values.summary.trim(),
    cell_ids: values.cells.map((cell) => cell.id),
    status: done ? "done" : "planned",
    done_at: done ? when : null,
    planned_at: done ? null : when,
    window_days: Number(values.window),
    rollback: orNull(values.rollback),
    ticket_ref: orNull(values.reference),
    target_kpi: orNull(values.kpi),
  };
}
// D9's register form (D9 §6, Q4): its values in React Hook Form and the draft, the defaults, and the body POST /changes takes.
