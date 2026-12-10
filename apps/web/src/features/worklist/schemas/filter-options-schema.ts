import { groupKindValues, kpiRefBetterValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { id } from "./common-schemas";

export const groupPageSchema = z.object({
  data: z.array(
    z.object({
      id,
      kind: z.enum(groupKindValues),
      name: z.string(),
      cell_count: z.number(),
    }),
  ),
  next_cursor: z.nullable(z.string()),
});

export const bandListSchema = z.object({ data: z.array(z.string()) });

export const kpiPageSchema = z.object({
  data: z.array(
    z.object({
      slot: z.number(),
      code: z.string(),
      name: z.string(),
      unit: z.string(),
      better: z.enum(kpiRefBetterValues),
    }),
  ),
  next_cursor: z.nullable(z.string()),
});
// The Zod shapes of O15's lists of values: groups, bands and KPIs (causes reuse the cause list's shape).
