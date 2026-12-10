import type { components } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { reportSchema } from "./report-schema";

export type ReportCreated = components["schemas"]["ReportCreated"];

export const reportCreatedSchema = z.object({
  report: reportSchema,
  schedule: z.nullable(
    z.object({
      id: z.uuid(),
      next_due_at: z.nullable(z.iso.datetime({ offset: true })),
    }),
  ),
  job: z.object({ id: z.string().check(z.regex(/^[0-9]+$/)) }),
});
// The Zod schema of the 202 answer of POST /reports (O10 §6): the report, its schedule or null, and the job that builds it.
