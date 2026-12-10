import type {
  AlertRule,
  AlertRuleCreate,
  Schedule,
  ScheduleCreate,
} from "./schedules-schema";

export const WAIT_DEFAULT = 90;

export type ScheduleValues = {
  name: string;
  cadence: Schedule["cadence"];
  weekday: string;
  monthDay: string;
  time: string;
  covers: "all" | "groups";
  groupIds: string[];
  kpis: "all" | "chosen";
  kpiSlots: string[];
  listId: string;
  excel: boolean;
  pdf: boolean;
  pdfTheme: Schedule["pdf_theme"];
  waitSourceIds: string[];
  waitMinutes: string;
};

export type RuleValues = {
  groupId: string;
  slot: string;
  operator: AlertRule["operator"];
  threshold: string;
  listId: string;
};

export const scheduleDefaults = (): ScheduleValues => ({
  name: "",
  cadence: "daily",
  weekday: "",
  monthDay: "",
  time: "07:00",
  covers: "all",
  groupIds: [],
  kpis: "all",
  kpiSlots: [],
  listId: "",
  excel: true,
  pdf: false,
  pdfTheme: "light",
  waitSourceIds: [],
  waitMinutes: String(WAIT_DEFAULT),
});

export function scheduleValuesOf(schedule: Schedule): ScheduleValues {
  const { scope } = schedule;
  return {
    name: schedule.name,
    cadence: schedule.cadence,
    weekday: schedule.weekday ? String(schedule.weekday) : "",
    monthDay: schedule.month_day ? String(schedule.month_day) : "",
    time: schedule.at_local,
    covers: scope.groups === "all" ? "all" : "groups",
    groupIds: scope.groups === "all" ? [] : scope.groups.map(({ id }) => id),
    kpis: scope.kpis === "all" ? "all" : "chosen",
    kpiSlots:
      scope.kpis === "all" ? [] : scope.kpis.map(({ slot }) => String(slot)),
    listId: schedule.recipient_list.id,
    excel: schedule.formats.includes("xlsx"),
    pdf: schedule.formats.includes("pdf"),
    pdfTheme: schedule.pdf_theme,
    waitSourceIds: schedule.wait_sources.map(({ id }) => id),
    waitMinutes: String(schedule.wait_minutes),
  };
}

export function scheduleRequest(
  values: ScheduleValues,
  fallbackName: string,
): ScheduleCreate {
  const { cadence } = values;
  const formats: ScheduleCreate["formats"] = [];
  if (values.excel) formats.push("xlsx");
  if (values.pdf) formats.push("pdf");
  return {
    name: values.name.trim() || fallbackName,
    cadence,
    weekday: cadence === "weekly" ? Number(values.weekday) : null,
    month_day: cadence === "monthly" ? Number(values.monthDay) : null,
    at_local: values.time,
    group_ids: values.covers === "all" ? null : values.groupIds,
    kpi_slots: values.kpis === "all" ? null : values.kpiSlots.map(Number),
    recipient_list_id: values.listId,
    formats,
    pdf_theme: values.pdfTheme,
    wait_source_ids: values.waitSourceIds,
    wait_minutes: Number(values.waitMinutes),
  };
}

export const ruleDefaults = (): RuleValues => ({
  groupId: "",
  slot: "",
  operator: "below",
  threshold: "",
  listId: "",
});

export const ruleValuesOf = (rule: AlertRule): RuleValues => ({
  groupId: rule.group.id,
  slot: String(rule.kpi.slot),
  operator: rule.operator,
  threshold: String(rule.threshold),
  listId: rule.recipient_list.id,
});

export const ruleRequest = (values: RuleValues): AlertRuleCreate => ({
  group_id: values.groupId,
  slot: Number(values.slot),
  operator: values.operator,
  threshold: Number(values.threshold),
  recipient_list_id: values.listId,
});

export function changedFields<T extends object>(
  before: T,
  after: T,
): Partial<T> {
  const keys = Object.keys(after) as (keyof T)[];
  const changed = keys.filter(
    (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
  return Object.fromEntries(
    changed.map((key) => [key, after[key]]),
  ) as Partial<T>;
}
// J12's form values (J12 §6): the defaults, the values of a held item, the create body, and the changed fields a PATCH sends.
