import {
  healthPartMetaStatusValues,
  noteStateValues,
  severityValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export const id = z.uuid();
export const maybeId = z.nullable(id);
export const instant = z.string();
export const day = z.string();
export const words = z.array(z.string());
export const maybeNumber = z.nullable(z.number());
export const maybeText = z.nullable(z.string());

export const severitySchema = z.enum(severityValues);
export const noteStateSchema = z.enum(noteStateValues);

export const partMetaSchema = z.object({
  status: z.enum(healthPartMetaStatusValues),
  checked_at: instant,
  trace_id: z.nullable(z.string()),
});

export const bandSchema = z.object({ low: z.number(), high: z.number() });

export const sparkSchema = z.object({
  values: z.array(maybeNumber),
  band: z.nullable(bandSchema),
  episode_from: z.nullable(day),
});

export const partialMarkSchema = z.object({
  files_loaded: z.number(),
  files_expected: z.number(),
  load_id: id,
});

export const staleMarkSchema = z.object({
  last_file_at: instant,
  usual_at: z.nullable(
    z.string().check(z.regex(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/)),
  ),
});

export const withheldActionSchema = z.object({
  action: z.string(),
  code: z.enum(withheldActionCodeValues),
  reason: z.string(),
  required_roles: words,
});

export const personRefSchema = z.object({ id, name: z.string() });

export const numberCheckSchema = z.object({
  matched: z.number(),
  total: z.number(),
  mismatches: z.array(
    z.object({ figure: z.string(), source_value: z.nullable(z.string()) }),
  ),
});

export const numberCheckSummarySchema = z.object({
  matched: z.number(),
  total: z.number(),
  held_back: z.number(),
});

export const segmentSchema = z.union([
  z.object({ text: z.string() }),
  z.object({
    figure: z.object({
      text: z.string(),
      fact_id: z.string(),
      check: z.enum(["match", "held"]),
    }),
  }),
]);

export const severityCountsSchema = z.object({
  all: z.number(),
  critical: z.number(),
  major: z.number(),
  minor: z.number(),
});
// The Zod shapes the worklist's answers share (D4, D1, E6): severities, bands, sparks, marks, withheld actions and number checks.
