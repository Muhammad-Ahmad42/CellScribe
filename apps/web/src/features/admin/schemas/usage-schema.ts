import { type components, missingCodeValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type UsageReport = components["schemas"]["UsageReport"];
export type UsageRow = components["schemas"]["UsageRow"];
export type UsageTotals = components["schemas"]["UsageTotals"];

const text = () => z.string().check(z.minLength(1));
const figure = z.nullable(z.number());

export const usageSchema = z.object({
  period: text(),
  periods: z.array(text()),
  data: z.array(
    z.object({
      workspace_id: text(),
      workspace_name: text(),
      active_cells: figure,
      reports: figure,
      model_tokens: figure,
      missing_reason: z.nullable(
        z.object({ code: z.enum(missingCodeValues), text: text() }),
      ),
    }),
  ),
  totals: z.object({
    active_cells: z.number(),
    reports: z.number(),
    model_tokens: z.number(),
  }),
  complete: z.boolean(),
  counted_to: z.nullable(text()),
});
// J18's usage report from the contract (J18 §6): a row per workspace, null for a figure not counted, and the totals.
