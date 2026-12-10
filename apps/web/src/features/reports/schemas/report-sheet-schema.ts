import {
  type components,
  missingCodeValues,
  severityValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type ReportSheetPage = components["schemas"]["ReportSheetPage"];
export type ReportSheetTablePage =
  components["schemas"]["ReportSheetTablePage"];
export type ReportSheetNotesPage =
  components["schemas"]["ReportSheetNotesPage"];
export type ReportSheetCell = components["schemas"]["ReportSheetCell"];
export type ReportSheetColumn = components["schemas"]["ReportSheetColumn"];
export type ReportSheetRow = components["schemas"]["ReportSheetRow"];
export type ReportSheetNote = components["schemas"]["ReportSheetNote"];

const count = z.int().check(z.gte(0));
const text = z.string().check(z.minLength(1));
const cursor = z.nullable(text);
const missing = z.nullable(z.object({ code: z.enum(missingCodeValues), text }));
const factId = z.string().check(z.regex(/^[a-z_]+\.[A-Za-z0-9_-]+$/));

const cellSchema = z.union([
  z.object({ type: z.literal("rank"), value: z.int().check(z.gte(1)) }),
  z.object({
    type: z.literal("cell"),
    name: text,
    sub: z.nullable(text),
  }),
  z.object({ type: z.literal("text"), value: z.string() }),
  z.object({
    type: z.literal("figure"),
    value: z.nullable(z.number()),
    unit: text,
    missing_reason: missing,
  }),
  z.object({
    type: z.literal("versus"),
    value: z.nullable(z.number()),
    normal: z.nullable(z.number()),
    unit: text,
    missing_reason: missing,
  }),
  z.object({ type: z.literal("count"), value: count, noun: text }),
  z.object({
    type: z.literal("cause"),
    family: text,
    confidence_word: text,
    confidence_pct: z.int().check(z.gte(0), z.lte(100)),
  }),
  z.object({ type: z.literal("cause"), not_enough_data: z.literal(true) }),
  z.object({ type: z.literal("severity"), value: z.enum(severityValues) }),
  z.object({
    type: z.literal("note"),
    state: z.enum([
      "approved",
      "pending_review",
      "none_minor",
      "none_not_enough_data",
    ]),
  }),
  z.object({
    type: z.literal("days"),
    from: z.iso.date(),
    to: z.nullable(z.iso.date()),
  }),
]);

const columnSchema = z.object({
  key: text,
  label: text,
  type: z.enum([
    "rank",
    "cell",
    "text",
    "figure",
    "versus",
    "count",
    "cause",
    "severity",
    "note",
    "days",
  ]),
  align: z.enum(["start", "end"]),
});

const rowSchema = z.object({
  id: text,
  issue_id: z.nullable(z.uuid()),
  cells: z.record(z.string(), cellSchema),
});

const segmentSchema = z.union([
  z.object({ text: z.string() }),
  z.object({
    figure: z.object({
      text: text,
      fact_id: factId,
      check: z.enum(["match", "held"]),
    }),
  }),
]);

const noteSchema = z.object({
  issue_id: z.uuid(),
  cell_name: text,
  kpi_name: text,
  state: z.enum(["approved", "pending_review"]),
  body: z.array(segmentSchema),
  fallback: z.nullable(
    z.object({
      sentence: text,
      facts: z.array(
        z.object({
          label: text,
          value: z.nullable(z.number()),
          unit: text,
          fact_id: factId,
        }),
      ),
    }),
  ),
  number_check: z.object({ matched: count, total: count }),
  data_used: z.array(text),
  not_checked: z.array(text),
});

export const reportSheetPageSchema = z.union([
  z.object({
    kind: z.literal("table"),
    columns: z.array(columnSchema).check(z.minLength(1)),
    data: z.array(rowSchema),
    total: count,
    next_cursor: cursor,
  }),
  z.object({
    kind: z.literal("notes"),
    data: z.array(noteSchema),
    total: count,
    next_cursor: cursor,
  }),
]);
// The Zod schema of getReportSheet (G2 §6): a page of a sheet's table rows or of its notes, each cell tagged by type.
