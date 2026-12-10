import {
  type components,
  topologyImportStateValues,
  topologyRejectedRowReasonCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type TopologyImport = components["schemas"]["TopologyImport"];
export type TopologyImportPage = components["schemas"]["TopologyImportPage"];
export type TopologyImportAccepted =
  components["schemas"]["TopologyImportAccepted"];
export type TopologyRejectedRow = components["schemas"]["TopologyRejectedRow"];
export type TopologyRejectPage = components["schemas"]["TopologyRejectPage"];

const text = () => z.string().check(z.minLength(1));
const count = () => z.nullable(z.number());

const importSchema = z.object({
  id: z.uuid(),
  file_name: text(),
  state: z.enum(topologyImportStateValues),
  rows_rejected: count(),
  sites_added: z.optional(count()),
  cells_updated: z.optional(count()),
});

export const sitesImportAcceptedSchema = z.object({
  import: importSchema,
  job: z.object({ id: text() }),
});

export const sitesImportPageSchema = z.object({
  data: z.array(importSchema),
  next_cursor: z.nullable(z.string()),
});

export const sitesRejectPageSchema = z.object({
  import_id: z.uuid(),
  total: z.number(),
  data: z.array(
    z.object({
      row: z.number(),
      column: z.string(),
      reason: z.object({
        code: z.enum(topologyRejectedRowReasonCodeValues),
        text: text(),
      }),
    }),
  ),
  next_cursor: z.nullable(z.string()),
});
// J9's import shapes (J9 §6.2; contract 3.8 Part A): J7's topology import accepted, its latest counts and its skipped rows, checked by Zod.
