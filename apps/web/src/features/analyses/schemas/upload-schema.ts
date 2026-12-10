import {
  type components,
  fileFailureCodeValues,
  fileStatusStateValues,
  fileStepValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  countSchema,
  daySchema,
  instantSchema,
  textSchema,
} from "./marks-schema";

export type FileStatus = components["schemas"]["FileStatus"];
export type FileAccepted = components["schemas"]["FileAccepted"];
export type FileStep = components["schemas"]["FileStep"];
export type FileFailure = components["schemas"]["FileFailure"];
export type UploadLimits = components["schemas"]["UploadLimits"];
export type DuplicateFileProblem =
  components["schemas"]["DuplicateFileProblem"];
export type DuplicateExisting = DuplicateFileProblem["existing"];

const nullableId = z.nullable(z.uuid());

const failureSchema = z.object({
  code: z.enum(fileFailureCodeValues),
  text: textSchema,
  rows_rejected: z.nullable(countSchema),
  trace_id: z.nullable(textSchema),
});

export const fileStatusSchema = z.object({
  id: z.uuid(),
  name: textSchema,
  size_bytes: z.int().check(z.gte(1)),
  sha256: z.string().check(z.regex(/^[0-9a-f]{64}$/)),
  received_at: instantSchema,
  state: z.enum(fileStatusStateValues),
  step: z.nullable(z.enum(fileStepValues)),
  load_id: nullableId,
  health_score: z.nullable(countSchema.check(z.lte(100))),
  days: z.nullable(z.object({ first: daySchema, last: daySchema })),
  reason: z.nullable(failureSchema),
  replaces_load_id: nullableId,
});

export const fileAcceptedSchema = z.object({
  file: fileStatusSchema,
  job: z.object({ id: textSchema }),
});

export const duplicateProblemSchema = z.object({
  type: z.literal("/problems/duplicate-file"),
  existing: z.object({
    file_id: z.uuid(),
    name: textSchema,
    loaded_at: instantSchema,
    load_id: nullableId,
  }),
});
// The Zod schemas of an upload (E3 §6, O11 §6): a received file's status, the 202 answer, and the duplicate's earlier file.
