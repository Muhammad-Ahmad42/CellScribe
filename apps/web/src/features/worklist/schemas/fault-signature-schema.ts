import {
  faultFamilyValues,
  missingCodeValues,
  severityValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { id, staleMarkSchema } from "./common-schemas";

const text = z.string().check(z.minLength(1));
const count = z.nullable(z.int().check(z.gte(0)));

const kpiSchema = z.object({ kpi_name: text, condition: text });

export const signatureRuleSchema = z.object({
  id,
  code: z.string().check(z.regex(/^[a-z0-9]+(?:_[a-z0-9]+)*$/)),
  family: z.enum(faultFamilyValues),
  name: text,
  kpis: z.array(kpiSchema).check(z.minLength(1)),
  fired_cells_today: count,
  fired_90d: count,
  last_fired_day: z.nullable(z.string()),
  counts_missing: z.nullable(
    z.object({ code: z.enum(missingCodeValues), text }),
  ),
  version: z.int().check(z.gte(1)),
});

export const signaturePageSchema = z.object({
  data: z.array(signatureRuleSchema),
  next_cursor: z.nullable(text),
  as_of: z.string(),
  stale: z.nullable(staleMarkSchema),
});

export const signatureIssuePageSchema = z.object({
  data: z.array(
    z.object({
      id,
      cell_name: text,
      kpi_name: text,
      severity: z.enum(severityValues),
      day: z.string(),
    }),
  ),
  next_cursor: z.nullable(text),
});
// The Zod shapes of the fault signatures' answers (D7 §6): the rules with their counts, and the issues one rule raised.
