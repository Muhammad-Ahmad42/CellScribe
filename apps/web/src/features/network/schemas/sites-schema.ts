import {
  cellPageAllowed_actionsValues,
  type components,
  ratValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type CellRow = components["schemas"]["CellRow"];
export type CellPage = components["schemas"]["CellPage"];
export type CellCorrection = components["schemas"]["CellCorrection"];
export type CellNeighbours = components["schemas"]["CellNeighbours"];
export type CellNeighbour = components["schemas"]["CellNeighbour"];
export type Group = components["schemas"]["Group"];
export type GroupRef = components["schemas"]["GroupRef"];
export type Rat = components["schemas"]["Rat"];
export type WithheldAction = components["schemas"]["WithheldAction"];

export const RATS: readonly Rat[] = ratValues;

export interface CellFilters {
  q?: string;
  rat?: Rat;
  region?: string;
  cluster?: string;
  limit: number;
  cursor?: string;
}

const text = () => z.string().check(z.minLength(1));
const whole = () => z.nullable(z.number());
const groupKind = z.enum(["region", "cluster", "vendor", "custom"]);
const groupRef = z.object({ id: z.uuid(), name: text(), kind: groupKind });

export const cellRowSchema = z.object({
  id: z.number(),
  name: text(),
  rat: z.enum(ratValues),
  band: z.nullable(z.string()),
  pci: whole(),
  eci: whole(),
  nci: whole(),
  arfcn: whole(),
  sector: whole(),
  azimuth_deg: whole(),
  site: z.nullable(
    z.object({
      id: z.uuid(),
      code: text(),
      lat: z.nullable(z.number()),
      lon: z.nullable(z.number()),
    }),
  ),
  region: z.nullable(groupRef),
  cluster: z.nullable(groupRef),
  neighbour_count: z.number(),
  first_seen: z.iso.date(),
  last_seen: z.iso.date(),
  version: z.number(),
});

export const cellPageSchema = z.object({
  data: z.array(cellRowSchema),
  next_cursor: z.nullable(z.string()),
  total: z.number(),
  site_count: z.number(),
  without_site: z.number(),
  allowed_actions: z.array(z.enum(cellPageAllowed_actionsValues)),
  withheld_actions: z.array(
    z.object({
      action: text(),
      reason: text(),
      required_roles: z.array(z.string()),
    }),
  ),
});

export const groupPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      kind: groupKind,
      name: text(),
      cell_count: z.number(),
    }),
  ),
  next_cursor: z.nullable(z.string()),
});

export const cellNeighboursSchema = z.object({
  cell_id: z.number(),
  day: z.nullable(z.string()),
  data: z.array(
    z.object({
      cell: z.object({ id: z.number(), name: text() }),
      site: z.nullable(z.string()),
    }),
  ),
});
// J9's shapes (J9 §6; contract 3.8 Part A): the cells page, one row, a correction, the groups and a cell's neighbours, checked by Zod.
