import * as z from "@/lib/zod";

import type { RunRequest } from "./run-command-schema";

export interface StartValues {
  data: "loaded" | "files";
  firstDay: string;
  lastDay: string;
  cells: "all" | "group" | "list";
  groupId: string;
  cellNames: string;
  kpis: "all" | "chosen";
  kpiSlots: string[];
}

export type StartField = keyof StartValues;

export type StartProblem =
  "firstDay" | "lastDay" | "lastBeforeFirst" | "group" | "names" | "kpis";

export const START_FIELDS: readonly StartField[] = [
  "data",
  "firstDay",
  "lastDay",
  "cells",
  "groupId",
  "cellNames",
  "kpis",
  "kpiSlots",
];

export const FIELD_OF_PATH: Readonly<Record<string, StartField>> = {
  first_day: "firstDay",
  last_day: "lastDay",
  "cells.group_id": "groupId",
  "cells.names": "cellNames",
  kpi_slots: "kpiSlots",
};

export function namesOf(text: string): string[] {
  return [...new Set(text.split(/[\s,]+/).filter(Boolean))];
}

function dayProblems(
  values: StartValues,
): Partial<Record<StartField, StartProblem>> {
  if (values.data !== "loaded") return {};
  if (!values.firstDay) return { firstDay: "firstDay" };
  if (!values.lastDay) return { lastDay: "lastDay" };
  return values.lastDay < values.firstDay ? { lastDay: "lastBeforeFirst" } : {};
}

export function checkStart(
  values: StartValues,
): Partial<Record<StartField, StartProblem>> {
  return {
    ...dayProblems(values),
    ...(values.cells === "group" && !values.groupId
      ? { groupId: "group" }
      : {}),
    ...(values.cells === "list" && namesOf(values.cellNames).length === 0
      ? { cellNames: "names" }
      : {}),
    ...(values.kpis === "chosen" && values.kpiSlots.length === 0
      ? { kpiSlots: "kpis" }
      : {}),
  };
}

const shape = {
  data: z.enum(["loaded", "files"]),
  firstDay: z.string(),
  lastDay: z.string(),
  cells: z.enum(["all", "group", "list"]),
  groupId: z.string(),
  cellNames: z.string(),
  kpis: z.enum(["all", "chosen"]),
  kpiSlots: z.array(z.string()),
};

export const startSchema = z.object(shape).check(
  z.superRefine((values, context) => {
    for (const [field, problem] of Object.entries(checkStart(values))) {
      context.issues.push({
        code: "custom",
        message: problem,
        path: [field],
        input: values[field as StartField],
      });
    }
  }),
);

export const startDraftSchema = z.partial(z.object(shape));

function cellsOf(values: StartValues): RunRequest["cells"] {
  if (values.cells === "group")
    return { kind: "group", group_id: values.groupId };
  if (values.cells === "list") {
    return { kind: "list", names: namesOf(values.cellNames) };
  }
  return { kind: "all" };
}

export function toRunRequest(
  values: StartValues,
  excluded: readonly number[],
): RunRequest {
  return {
    first_day: values.firstDay,
    last_day: values.lastDay,
    cells: cellsOf(values),
    excluded_cell_ids: [...excluded],
    kpi_slots: values.kpis === "all" ? null : values.kpiSlots.map(Number),
  };
}
// E2's field rules (E2 §6, proposed): days on loaded days in order, a group, names split and deduplicated, a KPI; the request body.
