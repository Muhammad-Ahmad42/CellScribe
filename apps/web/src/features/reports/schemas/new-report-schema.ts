import type { components } from "@cellscribe/contracts";

import * as z from "@/lib/zod";

export type ReportCreate = components["schemas"]["ReportCreate"];

export const COVERS = ["all", "groups", "cells"] as const;
export const CADENCES = ["daily", "weekly", "monthly"] as const;

export const newReportValuesSchema = z.object({
  firstDay: z.string(),
  lastDay: z.string(),
  covers: z.enum(COVERS),
  groupIds: z.array(z.string()),
  cellNames: z.string(),
  kpis: z.enum(["all", "chosen"]),
  kpiSlots: z.array(z.string()),
  listId: z.string(),
  excel: z.boolean(),
  pdf: z.boolean(),
  pdfTheme: z.enum(["light", "dark"]),
  scheduled: z.boolean(),
  cadence: z.enum(CADENCES),
  weekday: z.string(),
  monthDay: z.string(),
  time: z.string(),
});

export type NewReportValues = z.infer<typeof newReportValuesSchema>;

export function defaultValues(yesterday: string): NewReportValues {
  return {
    firstDay: yesterday,
    lastDay: yesterday,
    covers: "all",
    groupIds: [],
    cellNames: "",
    kpis: "all",
    kpiSlots: [],
    listId: "",
    excel: true,
    pdf: false,
    pdfTheme: "light",
    scheduled: false,
    cadence: "daily",
    weekday: "",
    monthDay: "",
    time: "07:00",
  };
}

export function namesOf(text: string): string[] {
  return [...new Set(text.split(/[\s,]+/).filter(Boolean))];
}

function coversOf(values: NewReportValues): ReportCreate["cells"] {
  if (values.covers === "groups") {
    return { kind: "groups", group_ids: values.groupIds };
  }
  if (values.covers === "cells") {
    return { kind: "list", names: namesOf(values.cellNames) };
  }
  return { kind: "all" };
}

function scheduleOf(values: NewReportValues): ReportCreate["schedule"] {
  if (!values.scheduled) return null;
  const { cadence } = values;
  return {
    cadence,
    weekday: cadence === "weekly" ? Number(values.weekday) : null,
    month_day: cadence === "monthly" ? Number(values.monthDay) : null,
    at_local: values.time,
  };
}

export function toRequest(values: NewReportValues): ReportCreate {
  const sends = values.listId !== "";
  const formats: ReportCreate["formats"] = [];
  if (sends && values.excel) formats.push("xlsx");
  if (sends && values.pdf) formats.push("pdf");
  return {
    period: { from: values.firstDay, to: values.lastDay },
    cells: coversOf(values),
    kpi_slots: values.kpis === "all" ? null : values.kpiSlots.map(Number),
    recipient_list_id: sends ? values.listId : null,
    formats,
    pdf_theme: values.pdfTheme,
    schedule: scheduleOf(values),
  };
}
// O10's form values (O10 §6): the draft's shape, the defaults, the names split as E2 splits them, and the request they make.
