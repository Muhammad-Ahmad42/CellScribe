import {
  type components,
  sessionUploadValues,
  testKindValues,
  visitAllowed_actionsValues,
  visitKindValues,
  visitPageAllowed_actionsValues,
  visitStateValues,
  visitWhereValues,
  withheldActionCodeValues,
} from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import {
  changeDetail,
  complaint,
  degrees,
  route,
  visitCell,
  visitPoint,
} from "./visits-detail-schema";

export type Visit = components["schemas"]["Visit"];
export type VisitPage = components["schemas"]["VisitPage"];
export type VisitCounts = components["schemas"]["VisitCounts"];
export type VisitCreate = components["schemas"]["VisitCreate"];
export type VisitKind = components["schemas"]["VisitKind"];
export type VisitState = components["schemas"]["VisitState"];
export type VisitSession = components["schemas"]["VisitSession"];
export type VisitWhere = Visit["where"];
export type TestPlanList = components["schemas"]["TestPlanList"];
export type TestPointList = components["schemas"]["TestPointList"];
export type TestPoint = components["schemas"]["TestPoint"];
export type VisitPerson = components["schemas"]["PersonRef"];
export type VisitWithheld = components["schemas"]["WithheldAction"];

const text = z.string().check(z.minLength(1));
const count = z.int().check(z.gte(0));
const instant = z.iso.datetime({ offset: true });
const person = z.object({ id: z.uuid(), name: text });
const cell = z.object({ id: z.int().check(z.gte(1)), name: text });

const withheld = z.object({
  action: text,
  code: z.enum(withheldActionCodeValues),
  reason: text,
  required_roles: z.array(text),
});

const session = z.object({
  id: z.uuid(),
  started_at: instant,
  ended_at: z.nullable(instant),
  upload: z.enum(sessionUploadValues),
  phase: z.nullable(z.enum(["before", "after"])),
  last_received_at: instant,
});

export const visitSchema = z.object({
  id: z.uuid(),
  day: z.iso.date(),
  due_at: instant,
  finished_at: z.nullable(instant),
  site: z.object({ code: text, lat: degrees(90), lon: degrees(180) }),
  cells: z.array(visitCell),
  kind: z.enum(visitKindValues),
  reason: text,
  complaint: z.nullable(complaint),
  change: z.nullable(changeDetail),
  test_plan: z.object({ id: z.uuid(), name: text }),
  tests: z.array(z.enum(testKindValues)),
  where: z.enum(visitWhereValues),
  point_count: count,
  points: z.array(visitPoint),
  route: z.nullable(route),
  state: z.enum(visitStateValues),
  assignee: z.nullable(person),
  sessions: z.array(session),
  version: z.int().check(z.gte(1)),
  allowed_actions: z.array(z.enum(visitAllowed_actionsValues)),
  withheld_actions: z.array(withheld),
});

export const visitPageSchema = z.object({
  data: z.array(visitSchema),
  next_cursor: z.nullable(text),
  total: count,
  day: z.iso.date(),
  counts: z.object({
    all: count,
    not_assigned: count,
    assigned: count,
    in_progress: count,
    done: count,
  }),
  removed: z.array(z.uuid()),
  sync_cursor: z.nullable(text),
  allowed_actions: z.array(z.enum(visitPageAllowed_actionsValues)),
  withheld_actions: z.array(withheld),
});

export const visitPeopleSchema = z.object({
  data: z.array(person),
  truncated: z.boolean(),
});

export const testPlanListSchema = z.object({
  data: z.array(z.object({ id: z.uuid(), name: text })),
});

export const testPointListSchema = z.object({
  change_id: z.uuid(),
  data: z.array(
    z.object({
      id: z.uuid(),
      name: text,
      lat: z.number(),
      lon: z.number(),
      near_cell: cell,
    }),
  ),
  not_enough: z.nullable(
    z.object({ cells_without_place: z.int().check(z.gte(1)) }),
  ),
});

export type VisitPeople = z.infer<typeof visitPeopleSchema>;
export type CellMatch = { id: number; name: string; site: string };
export type CellMatches = { data: CellMatch[] };

export const cellMatchesSchema = z.object({
  data: z.array(
    z.object({
      id: z.int().check(z.gte(1)),
      name: text,
      site: z.object({ code: text }),
    }),
  ),
});

export const changeOptionsSchema = z.object({
  data: z.array(
    z.object({ id: z.uuid(), summary: text, ticket_ref: z.nullable(text) }),
  ),
});

export type ChangeOption = z.infer<typeof changeOptionsSchema>["data"][number];
export type ChangeOptions = z.infer<typeof changeOptionsSchema>;
// K13's shapes (K13 §6; contract Part C): a day of visits, field engineers, test plans, test points, cells and changes, checked by Zod.
