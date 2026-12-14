import {
  answerStatusValues,
  answerStepKindValues,
  answerStepStateValues,
  answerToolValues,
  type components,
  factKindValues,
  factPeriodGrainValues,
  kpiRefBetterValues,
  missingCodeValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

type Schemas = components["schemas"];

export type Answer = Schemas["Answer"];
export type AnswerFact = Schemas["AnswerFact"];
export type AnswerSegment = Schemas["AnswerSegment"];
export type AnswerStep = Schemas["AnswerStep"];
export type AnswerCitation = Schemas["AnswerCitation"];
export type IssueCitation = Schemas["IssueCitation"];
export type CitedNote = Schemas["CitedNote"];
export type QuestionAccepted = Schemas["QuestionAccepted"];
export type QuestionCreate = Schemas["QuestionCreate"];
export type IssueLabel = Pick<Schemas["Issue"], "id" | "cell" | "kpi" | "day">;
export type AddedToNote = Pick<Schemas["Note"], "id" | "version">;

const text = z.string().check(z.minLength(1));
const instant = z.iso.datetime({ offset: true });
const count = z.int().check(z.gte(0));
const cellRef = z.object({ id: z.int(), name: text });
const kpiRef = z.object({
  code: text,
  name: text,
  unit: text,
  better: z.enum(kpiRefBetterValues),
});
const withheld = z.object({
  action: text,
  code: z.enum(withheldActionCodeValues),
  reason: text,
  required_roles: z.array(text),
});

const factSchema = z.object({
  id: text,
  kind: z.enum(factKindValues),
  label: text,
  value: z.nullable(z.number()),
  unit: z.nullable(text),
  at: z.nullable(instant),
  missing_reason: z.nullable(
    z.object({ code: z.enum(missingCodeValues), text }),
  ),
  cell: z.nullable(cellRef),
  period: z.object({
    grain: z.enum(factPeriodGrainValues),
    from: instant,
    to: instant,
  }),
  sources: z.array(
    z.object({
      file: z.nullable(text),
      row: z.nullable(count),
      rows: z.nullable(count),
      load_id: z.nullable(z.uuid()),
    }),
  ),
});

const citationSchema = z.union([
  z.object({
    kind: z.literal("issue"),
    id: z.uuid(),
    cell_name: text,
    kpi_name: text,
    day: z.iso.date(),
    note: z.nullable(
      z.object({
        id: z.uuid(),
        version: count,
        allowed_actions: z.array(z.literal("edit")),
        withheld_actions: z.array(withheld),
      }),
    ),
  }),
  z.object({ kind: z.literal("cell"), id: z.int(), name: text }),
  z.object({ kind: z.literal("document"), id: z.uuid(), title: text }),
]);

const stepSchema = z.object({
  kind: z.enum(answerStepKindValues),
  tool: z.nullable(z.enum(answerToolValues)),
  detail: z.nullable(text),
  rows: z.nullable(count),
  state: z.enum(answerStepStateValues),
});

export const answerSchema = z.object({
  id: z.uuid(),
  text,
  issue_id: z.nullable(z.uuid()),
  status: z.enum(answerStatusValues),
  asked_at: instant,
  understood: z.nullable(
    z.object({
      cells: z.array(cellRef),
      kpis: z.array(kpiRef),
      days: z.array(z.iso.date()),
    }),
  ),
  steps: z.array(stepSchema),
  segments: z.array(z.union([z.object({ text }), z.object({ fact_id: text })])),
  facts: z.array(factSchema),
  number_check: z.nullable(
    z.object({
      matched: count,
      total: count,
      mismatches: z.array(
        z.object({ figure: text, source_value: z.nullable(text) }),
      ),
    }),
  ),
  data_used: z.array(text),
  not_checked: z.array(text),
  confidence: z.nullable(
    z.object({ pct: z.number(), word: text, basis: z.nullable(text) }),
  ),
  not_enough_data: z.nullable(z.object({ reason: text })),
  facts_only: z.nullable(
    z.object({ reason: z.enum(["number_check", "model_unavailable"]) }),
  ),
  citations: z.array(citationSchema),
  stale: z.nullable(
    z.object({ last_file_at: instant, usual_at: z.nullable(text) }),
  ),
  partial: z.nullable(
    z.object({
      files_loaded: count,
      files_expected: count,
      load_id: z.uuid(),
      missing: z.optional(z.array(text)),
    }),
  ),
  trace_id: z.nullable(text),
});

export const questionAcceptedSchema = z.object({
  answer: answerSchema,
  job: z.object({ id: text }),
});

export const issueLabelSchema = z.object({
  id: z.uuid(),
  cell: z.object({ name: text }),
  kpi: z.object({ name: text }),
  day: z.iso.date(),
});

export const addedToNoteSchema = z.object({ id: z.uuid(), version: count });
// D11's contract types and the Zod schemas of its reads (D11 §6): the answer, the 202, the issue's label, the note's version.
