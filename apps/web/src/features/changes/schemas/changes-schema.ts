import {
  type components,
  changeRowOriginValues,
  changeStatusValues,
  changeVerdictStateValues,
  kpiRefBetterValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type ChangePage = components["schemas"]["ChangePage"];
export type ChangeRow = components["schemas"]["ChangeRow"];
export type ChangeCounts = components["schemas"]["ChangeCounts"];
export type ChangeCreate = components["schemas"]["ChangeCreate"];
export type ChangeVerdictState = components["schemas"]["ChangeVerdictState"];
export type ChangesWithheld = components["schemas"]["WithheldAction"];
export type ChangesKpi = components["schemas"]["KpiDefinition"];
export type ChangesKpiPage = components["schemas"]["KpiPage"];

export const CHANGES_VERDICTS = [
  "waiting",
  "pass",
  "fail",
  "not_enough_data",
] as const;

export type ChangesVerdict = (typeof CHANGES_VERDICTS)[number];

export interface ChangesFilters {
  verdict?: ChangesVerdict;
  cursor?: string;
  limit?: number;
}

export type CellMatch = { id: number; name: string; site: string | null };

export type ChangeRegistered = Pick<ChangeRow, "id" | "summary">;

const text = z.string().check(z.minLength(1));
const count = z.int().check(z.gte(0));
const instant = z.iso.datetime({ offset: true });
const person = z.object({ id: z.uuid(), name: text });

const rowSchema = z.object({
  id: z.uuid(),
  summary: text,
  ticket_ref: z.nullable(text),
  status: z.enum(changeStatusValues),
  planned_at: z.nullable(instant),
  done_at: z.nullable(instant),
  window_days: z.int().check(z.gte(1)),
  after_window_end: z.nullable(instant),
  cell_count: count,
  cells: z.array(z.object({ id: z.int(), name: text })),
  target_kpi: z.nullable(
    z.object({
      code: text,
      name: text,
      unit: text,
      better: z.enum(kpiRefBetterValues),
    }),
  ),
  verdict_state: z.nullable(z.enum(changeVerdictStateValues)),
  accepted: z.nullable(z.object({ by: person, at: instant })),
  origin: z.enum(changeRowOriginValues),
  email_id: z.nullable(z.uuid()),
  registered_by: z.nullable(person),
  registered_at: instant,
});

export const changePageSchema = z.object({
  data: z.array(rowSchema),
  next_cursor: z.nullable(text),
  total: count,
  counts: z.object({
    all: count,
    waiting: count,
    pass: count,
    fail: count,
    not_enough_data: count,
  }),
  allowed_actions: z.array(z.literal("register")),
  withheld_actions: z.array(
    z.object({
      action: text,
      code: z.enum(withheldActionCodeValues),
      reason: text,
      required_roles: z.array(text),
    }),
  ),
});

export const changeRegisteredSchema = z.object({ id: z.uuid(), summary: text });

export const cellMatchPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.int(),
      name: text,
      site: z.nullable(z.object({ code: text })),
    }),
  ),
});

export const kpiPageSchema = z.object({
  data: z.array(
    z.object({
      slot: z.int(),
      code: text,
      name: text,
      unit: text,
      better: z.enum(kpiRefBetterValues),
    }),
  ),
  next_cursor: z.nullable(text),
});
// D9's types from the contract and the Zod schemas of its reads and write (D9 §6): the changes page, the answer, the cells, the KPIs.
