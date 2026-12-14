import { factKindValues, missingCodeValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { day, id, maybeId, maybeNumber } from "./common-schemas";

const instant = z.iso.datetime({ offset: true });
const maybeInstant = z.nullable(instant);
const text = z.string().check(z.minLength(1));
const maybeLabel = z.nullable(text);

const missingSchema = z.object({
  code: z.enum(missingCodeValues),
  text,
});

const kpiSchema = z.object({
  code: z.string(),
  name: text,
  unit: text,
  agg: z.enum(["ratio", "sum", "mean", "max", "min"]),
  numerator_label: maybeLabel,
  denominator_label: maybeLabel,
  weight_kpi_name: maybeLabel,
  approximate: z.boolean(),
});

const named = z.object({ id, name: text });

const scopeSchema = z.object({
  cells: z.array(z.object({ id: z.number(), name: text })),
  cell_count: z.number(),
  group: z.nullable(named),
  episode: z.nullable(named),
  site: maybeLabel,
});

const fileSchema = z.object({
  name: text,
  sha256: z.string(),
  received_at: instant,
  via: z.enum(["mailbox", "upload"]),
  uploaded_by_name: maybeLabel,
  mailbox_name: maybeLabel,
  message_id: maybeLabel,
  retained_until: maybeInstant,
  removed_at: maybeInstant,
});

const loadSchema = z.object({
  id,
  state: z.enum(["current", "superseded"]),
  loaded_at: instant,
  superseded_by: maybeId,
  file: fileSchema,
});

const rowSchema = z.object({
  file_row: z.number(),
  load_id: id,
  values: z.record(z.string(), z.union([z.number(), z.string(), z.null()])),
  missing: z.record(
    z.string(),
    z.enum(["zero_division", "nil", "blank", "not_a_number", "outage"]),
  ),
  marks: z.array(z.enum(["outage", "partial_hour", "corrected"])),
});

export const factRowPageSchema = z.object({
  columns: z.array(
    z.object({ key: z.string(), unit: maybeLabel, numeric: z.boolean() }),
  ),
  data: z.array(rowSchema),
  total: z.number(),
  next_cursor: maybeLabel,
  removed_at: maybeInstant,
  kept_for_days: maybeNumber,
});

export const factSchema = z.object({
  id: z.string(),
  kind: z.enum(factKindValues),
  value: maybeNumber,
  unit: maybeLabel,
  missing_reason: z.nullable(missingSchema),
  kpi: z.nullable(kpiSchema),
  calculation: z.nullable(
    z.object({
      terms: z.array(z.object({ value: z.number(), label: text })),
      result: z.number(),
    }),
  ),
  scope: scopeSchema,
  period: z.object({
    grain: z.enum(["day", "hour", "range"]),
    from: instant,
    to: instant,
  }),
  coverage: z.nullable(
    z.object({ hours: z.number(), of: z.number(), outage_hours: z.number() }),
  ),
  baseline: z.nullable(
    z.object({
      window_days: z.number(),
      days_used: z.number(),
      window_end: day,
      p10: z.number(),
      p90: z.number(),
    }),
  ),
  alarm: z.nullable(
    z.object({
      name: text,
      site: text,
      raised_at: instant,
      cleared_at: maybeInstant,
    }),
  ),
  change: z.nullable(
    z.object({ id: text, title: text, registered_at: instant }),
  ),
  loads: z.array(loadSchema),
  rows: z.nullable(factRowPageSchema),
  packet: z.nullable(z.object({ id, sha256: z.string(), created_at: instant })),
});

export const goneSchema = z.object({ removed_at: instant });
// The Zod shapes of GET /facts/{factId} and its rows page (O5 §6): the fact, its KPI, scope, loads, rows and packet.
