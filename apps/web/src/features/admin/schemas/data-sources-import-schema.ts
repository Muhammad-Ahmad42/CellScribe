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
const instant = () => z.iso.datetime({ offset: true });
const count = () => z.nullable(z.number());

export const topologyImportSchema = z.object({
  id: z.uuid(),
  file_name: text(),
  size_bytes: z.number(),
  state: z.enum(topologyImportStateValues),
  started_at: instant(),
  finished_at: z.nullable(instant()),
  imported_by: z.object({ id: z.uuid(), name: text() }),
  sites: count(),
  cells: count(),
  groups: count(),
  rows_rejected: count(),
  reason: z.nullable(z.string()),
});

export const topologyImportPageSchema = z.object({
  data: z.array(topologyImportSchema),
  next_cursor: z.nullable(z.string()),
  totals: z.object({
    sites: z.number(),
    cells: z.number(),
    groups: z.number(),
  }),
});

export const topologyImportAcceptedSchema = z.object({
  import: topologyImportSchema,
  job: z.object({ id: text() }),
});

export const topologyRejectPageSchema = z.object({
  import_id: z.uuid(),
  file_name: text(),
  total: z.number(),
  data: z.array(
    z.object({
      row: z.number(),
      column: text(),
      reason: z.object({
        code: z.enum(topologyRejectedRowReasonCodeValues),
        text: text(),
      }),
    }),
  ),
  next_cursor: z.nullable(z.string()),
});
// J7's site list shapes (J7 §6; contract Part B): the imports page with its totals, an upload's 202 and a page of rejected rows.
