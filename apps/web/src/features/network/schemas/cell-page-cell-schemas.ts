import {
  cellStateValues,
  dataGrainValues,
  neighbourFindingKindValues,
  ratValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  day,
  groupRefSchema,
  kpiRefSchema,
  maybeNumber,
  maybeText,
  missingReasonSchema,
  namedCellSchema,
  severitySchema,
  staleSchema,
} from "./cell-page-common-schemas";

export const cellStateSchema = z.enum(cellStateValues);

export const cellDetailSchema = z.object({
  id: z.number(),
  name: z.string(),
  rat: z.enum(ratValues),
  band: maybeText,
  sector: maybeNumber,
  pci: maybeNumber,
  azimuth_deg: maybeNumber,
  site: z.nullable(
    z.object({
      id: z.string(),
      code: z.string(),
      lat: maybeNumber,
      lon: maybeNumber,
    }),
  ),
  groups: z.array(groupRefSchema),
  first_seen: day,
  last_seen: day,
  state: cellStateSchema,
  as_of_day: z.nullable(day),
  granularity: z.enum(dataGrainValues),
  open_issues: z.nullable(
    z.array(
      z.object({
        id: z.string(),
        kpi: kpiRefSchema,
        value: maybeNumber,
        normal: maybeNumber,
        missing_reason: missingReasonSchema,
        severity: severitySchema,
      }),
    ),
  ),
  stale: staleSchema,
  version: z.number(),
});

export const cellNeighboursSchema = z.object({
  cell_id: z.number(),
  day: z.nullable(day),
  data: z.array(
    z.object({
      cell: namedCellSchema,
      site: maybeText,
      state: cellStateSchema,
      handover: z.nullable(
        z.object({
          value: maybeNumber,
          normal: maybeNumber,
          attempts: maybeNumber,
        }),
      ),
    }),
  ),
  findings: z.array(
    z.object({
      kind: z.enum(neighbourFindingKindValues),
      cell: namedCellSchema,
      value: maybeNumber,
      normal: maybeNumber,
      unit: maybeText,
      day,
    }),
  ),
});
// The Zod shapes of GET /cells/{cellId} and GET /cells/{cellId}/neighbours (D5 §6).
