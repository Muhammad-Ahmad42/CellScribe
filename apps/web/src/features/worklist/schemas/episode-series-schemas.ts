import * as z from "@/lib/zod";

import {
  day,
  id,
  instant,
  maybeNumber,
  maybeText,
  severitySchema,
  sparkSchema,
} from "./common-schemas";

export const episodePageSchema = z.object({
  checked_at: instant,
  data: z.array(
    z.object({
      id,
      name: z.string(),
      severity: severitySchema,
      start: z.string(),
      end: maybeText,
      cell_count: z.number(),
      site_count: z.number(),
      kpi_short_names: z.array(z.string()),
      cause: z.nullable(
        z.object({
          family: z.string(),
          confidence_pct: z.number(),
          confidence_word: z.string(),
        }),
      ),
      spark: sparkSchema,
    }),
  ),
  next_cursor: maybeText,
});

export const cellSeriesSchema = z.object({
  cell_id: z.number(),
  kpi_code: z.string(),
  unit: z.string(),
  grain: z.enum(["day", "hour"]),
  points: z.array(
    z.object({
      day,
      hour: maybeNumber,
      value: maybeNumber,
      low: maybeNumber,
      high: maybeNumber,
    }),
  ),
});
// The Zod shapes of GET /episodes (E6's episode cards) and GET /cells/{cellId}/series (D4's trend).
