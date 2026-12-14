import { type components, groupKindValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { listRowPageSchema } from "./recipient-list-admin-schema";

export type GroupPage = components["schemas"]["GroupPage"];
export type Group = components["schemas"]["Group"];
export type KpiPage = components["schemas"]["KpiPage"];
export type KpiDefinition = components["schemas"]["KpiDefinition"];
export type RecipientListPage = components["schemas"]["RecipientListPage"];
export type RecipientList = components["schemas"]["RecipientList"];

const text = z.string().check(z.minLength(1));
const cursor = z.nullable(text);
const count = z.int().check(z.gte(0));

export const groupPageSchema = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      kind: z.enum(groupKindValues),
      name: text,
      cell_count: count,
    }),
  ),
  next_cursor: cursor,
});

export const kpiPageSchema = z.object({
  data: z.array(
    z.object({
      slot: z.int().check(z.gte(1)),
      code: text,
      name: text,
      unit: text,
      better: z.enum(["higher", "lower"]),
    }),
  ),
  next_cursor: cursor,
});

export const recipientListPageSchema = listRowPageSchema;
// The Zod schemas of O10's choice reads (O10 §6): the cell groups, the KPI catalogue and the recipient lists (B81).
