import * as z from "@/lib/zod";

import {
  type KpiValues,
  limitOf,
  wholeOf,
  type WorkspaceSettingsValues,
} from "./workspace-settings-form-schema";
import type { KpiSetting } from "./workspace-settings-schema";

export type SettingsProblem =
  | "nameMissing"
  | "operatorMissing"
  | "regionMissing"
  | "length80"
  | "length120"
  | "zoneMissing"
  | "threshold"
  | "stale"
  | "number"
  | "percent"
  | "alarmHigher"
  | "alarmLower";

type Issue = { path: string; problem: SettingsProblem };

const TEXTS = [
  ["name", "nameMissing", 80],
  ["operator_name", "operatorMissing", 120],
  ["region", "regionMissing", 80],
] as const;

function textIssues(values: WorkspaceSettingsValues): Issue[] {
  return TEXTS.flatMap(([path, missing, max]): Issue[] => {
    const text = values[path].trim();
    if (!text) return [{ path, problem: missing }];
    if (text.length < 2 || text.length > max) {
      return [{ path, problem: max === 80 ? "length80" : "length120" }];
    }
    return [];
  });
}

function limitIssues(values: WorkspaceSettingsValues): Issue[] {
  const issues: Issue[] = [];
  if (!values.time_zone)
    issues.push({ path: "time_zone", problem: "zoneMissing" });
  const threshold = wholeOf(values.data_health_threshold);
  if (threshold === null || threshold > 100) {
    issues.push({ path: "data_health_threshold", problem: "threshold" });
  }
  const stale = wholeOf(values.stale_after_hours);
  if (stale === null || stale < 24 || stale > 72) {
    issues.push({ path: "stale_after_hours", problem: "stale" });
  }
  return issues;
}

function limitProblem(text: string, unit: string): SettingsProblem | null {
  const value = limitOf(text);
  if (value === null) return null;
  if (!Number.isFinite(value)) return "number";
  if (unit === "%" && (value < 0 || value > 100)) return "percent";
  return null;
}

function rowIssues(typed: KpiValues, row: KpiSetting, index: number): Issue[] {
  const at = (field: string) => `kpis.${index}.${field}`;
  const target = limitProblem(typed.target, row.unit);
  const alarm = limitProblem(typed.alarm_at, row.unit);
  const issues: Issue[] = [];
  if (target) issues.push({ path: at("target"), problem: target });
  if (alarm) issues.push({ path: at("alarm_at"), problem: alarm });
  const [goal, level] = [limitOf(typed.target), limitOf(typed.alarm_at)];
  if (target || alarm || goal === null || level === null) return issues;
  const higher = row.better === "higher";
  if (higher ? level > goal : level < goal) {
    issues.push({
      path: at("alarm_at"),
      problem: higher ? "alarmHigher" : "alarmLower",
    });
  }
  return issues;
}

export function settingsIssues(
  values: WorkspaceSettingsValues,
  rows: readonly KpiSetting[],
): Issue[] {
  const kpis = rows.flatMap((row, index) => {
    const typed = values.kpis[index];
    return typed ? rowIssues(typed, row, index) : [];
  });
  return [...textIssues(values), ...limitIssues(values), ...kpis];
}

export function workspaceSettingsRules(rows: readonly KpiSetting[]) {
  return z.custom<WorkspaceSettingsValues>().check(
    z.superRefine((values, context) => {
      for (const { path, problem } of settingsIssues(values, rows)) {
        context.issues.push({
          code: "custom",
          message: problem,
          path: path
            .split(".")
            .map((part) => (/^\d+$/.test(part) ? Number(part) : part)),
          input: values,
        });
      }
    }),
  );
}
// J6's field rules (J6 §6; P52, P73): names 2 to 80 (120), a zone, 0 to 100 and 24 to 72, limits in range, the alarm on the worse side.
