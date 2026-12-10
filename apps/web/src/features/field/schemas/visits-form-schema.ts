import { visitKindValues, visitWhereValues } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

import { zonedInstant } from "../lib/visits-time";
import type { VisitCreate, VisitKind } from "./visits-schema";

export const visitFormValuesSchema = z.object({
  kind: z.enum(visitKindValues),
  changeId: z.string(),
  cells: z.array(
    z.object({ id: z.number(), name: z.string(), site: z.string() }),
  ),
  reason: z.string(),
  day: z.string(),
  time: z.string(),
  assigneeId: z.string(),
  planId: z.string(),
  where: z.enum(visitWhereValues),
});

export type VisitFormValues = z.infer<typeof visitFormValuesSchema>;
export type VisitFormCell = VisitFormValues["cells"][number];

export function defaultValues(
  today: string,
  kind: VisitKind = "issue",
  changeId = "",
): VisitFormValues {
  return {
    kind,
    changeId,
    cells: [],
    reason: "",
    day: today,
    time: "",
    assigneeId: "",
    planId: "",
    where: "points",
  };
}

export function toRequest(
  values: VisitFormValues,
  zone: string,
  pointIds: readonly string[],
): VisitCreate {
  const isChange = values.kind === "change";
  return {
    kind: values.kind,
    reason: values.reason.trim(),
    cell_ids: values.cells.map(({ id }) => id),
    due_at: zonedInstant(values.day, values.time, zone),
    assignee_id: values.assigneeId || null,
    test_plan_id: values.planId,
    where: values.where,
    change_id: isChange ? values.changeId : null,
    test_point_ids: isChange ? [...pointIds] : [],
  };
}
// K13's plan form values (K13 §6, §8) as React Hook Form and the draft hold them, and the request they make once checked.
