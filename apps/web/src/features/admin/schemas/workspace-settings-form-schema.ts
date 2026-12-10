import type {
  KpiSetting,
  KpiSettingUpdate,
  WorkspaceSettings,
  WorkspaceSettingsUpdate,
} from "./workspace-settings-schema";

export interface KpiValues {
  slot: number;
  target: string;
  alarm_at: string;
}

export interface WorkspaceSettingsValues {
  name: string;
  operator_name: string;
  region: string;
  time_zone: string;
  data_health_threshold: string;
  stale_after_hours: string;
  kpis: KpiValues[];
}

export interface KpiChange {
  index: number;
  row: KpiSetting;
  body: KpiSettingUpdate;
}

const TEXT_FIELDS = ["name", "operator_name", "region", "time_zone"] as const;
const WHOLE = /^\d+$/;

const limitText = (value: number | null) =>
  value === null ? "" : String(value);

export function kpiValuesOf(rows: readonly KpiSetting[]): KpiValues[] {
  return rows.map((row) => ({
    slot: row.slot,
    target: limitText(row.target),
    alarm_at: limitText(row.alarm_at),
  }));
}

export function valuesOf(
  settings: WorkspaceSettings,
  rows: readonly KpiSetting[],
): WorkspaceSettingsValues {
  return {
    name: settings.name,
    operator_name: settings.operator_name,
    region: settings.region,
    time_zone: settings.time_zone,
    data_health_threshold: String(settings.data_health_threshold),
    stale_after_hours: String(settings.stale_after_hours),
    kpis: kpiValuesOf(rows),
  };
}

export function limitOf(text: string): number | null {
  const trimmed = text.trim();
  return trimmed === "" ? null : Number(trimmed);
}

export function wholeOf(text: string): number | null {
  const trimmed = text.trim();
  return WHOLE.test(trimmed) ? Number(trimmed) : null;
}

export function toSettingsUpdate(
  saved: WorkspaceSettings,
  values: WorkspaceSettingsValues,
): WorkspaceSettingsUpdate | null {
  const body: WorkspaceSettingsUpdate = {};
  for (const field of TEXT_FIELDS) {
    const value = values[field].trim();
    if (value !== saved[field]) body[field] = value;
  }
  const threshold = wholeOf(values.data_health_threshold);
  if (threshold !== saved.data_health_threshold && threshold !== null) {
    body.data_health_threshold = threshold;
  }
  const stale = wholeOf(values.stale_after_hours);
  if (stale !== saved.stale_after_hours && stale !== null) {
    body.stale_after_hours = stale;
  }
  return Object.keys(body).length ? body : null;
}

export function kpiChangesOf(
  rows: readonly KpiSetting[],
  values: WorkspaceSettingsValues,
): KpiChange[] {
  return rows.flatMap((row, index) => {
    const typed = values.kpis[index];
    if (!typed) return [];
    const body: KpiSettingUpdate = {};
    const target = limitOf(typed.target);
    const alarm = limitOf(typed.alarm_at);
    if (target !== row.target) body.target = target;
    if (alarm !== row.alarm_at) body.alarm_at = alarm;
    return Object.keys(body).length ? [{ index, row, body }] : [];
  });
}

export function sameValues(
  one: WorkspaceSettingsValues,
  other: WorkspaceSettingsValues,
): boolean {
  const flat = (values: WorkspaceSettingsValues) =>
    JSON.stringify(values, (_key, value: unknown) =>
      typeof value === "string" ? value.trim() : value,
    );
  return flat(one) === flat(other);
}
// J6's form values (J6 §6, §7): the two cards and the KPI rows as typed text, and the changed parts each PATCH sends.
