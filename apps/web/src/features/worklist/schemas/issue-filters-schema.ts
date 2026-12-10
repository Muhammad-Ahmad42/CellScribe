import { severityValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export const PERIODS = ["7d", "14d", "28d"] as const;

export const issueFiltersSchema = z.object({
  group: z.string(),
  band: z.array(z.string()),
  severity: z.array(z.enum(severityValues)),
  kpi: z.string(),
  cause: z.array(z.string()),
  period: z.enum(PERIODS),
});

export type IssueFiltersDraft = z.infer<typeof issueFiltersSchema>;

export const EMPTY_DRAFT: IssueFiltersDraft = {
  group: "",
  band: [],
  severity: [],
  kpi: "",
  cause: [],
  period: "14d",
};
// O15's draft (O15 §7): the six filters as the drawer holds them in React Hook Form, empty strings for "All groups" and "Any KPI".
