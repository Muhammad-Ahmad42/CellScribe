import {
  causeStateValues,
  missingCodeValues,
  severityValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export const maybeNumber = z.nullable(z.number());
export const maybeText = z.nullable(z.string());
export const day = z.string();

export const severitySchema = z.enum(severityValues);
export const causeStateSchema = z.enum(causeStateValues);

export const missingReasonSchema = z.nullable(
  z.object({ code: z.enum(missingCodeValues), text: z.string() }),
);

export const kpiRefSchema = z.object({
  code: z.string(),
  name: z.string(),
  unit: z.string(),
  better: z.enum(["higher", "lower"]),
});

export const groupRefSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(["region", "cluster", "vendor", "custom"]),
});

export const staleSchema = z.nullable(
  z.object({ last_file_at: z.string(), usual_at: maybeText }),
);

export const namedCellSchema = z.object({ id: z.number(), name: z.string() });
// The Zod shapes D5's answers share: figures, severities, missing reasons, KPI and group references, the stale mark.
