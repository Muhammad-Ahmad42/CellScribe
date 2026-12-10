"use client";

import { type FormEvent, useRef, useState } from "react";

import { useSessionActions } from "@/lib/session";

import {
  type PartResult,
  verdictOf,
} from "../lib/workspace-settings-save-flow";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import {
  kpiChangesOf,
  toSettingsUpdate,
  valuesOf,
  type WorkspaceSettingsValues,
} from "../schemas/workspace-settings-form-schema";
import {
  saveKpiSetting,
  saveSettings,
} from "../store/workspace-settings-store";
import type { WorkspaceSettingsReads } from "./use-workspace-settings";
import type { WorkspaceSettingsForm } from "./use-workspace-settings-form";
import { useWorkspaceSettingsVerdict } from "./use-workspace-settings-verdict";

type SaveOptions = {
  workspaceId: string;
  reads: WorkspaceSettingsReads;
  api: WorkspaceSettingsForm;
  words: WorkspaceSettingsWords;
};

async function runParts(
  { workspaceId, reads, api }: SaveOptions,
  values: WorkspaceSettingsValues,
) {
  const settings = reads.settingsStore.getState().resource.data;
  const results: PartResult[] = [];
  const body = settings ? toSettingsUpdate(settings, values) : null;
  if (body) {
    const outcome = await saveSettings(reads.settingsStore, workspaceId, body);
    results.push({ part: "settings", index: null, outcome });
  }
  for (const change of kpiChangesOf(api.rows, values)) {
    const { row, body: kpi } = change;
    const outcome = await saveKpiSetting(reads.kpiStore, workspaceId, row, kpi);
    results.push({ part: "kpis", index: change.index, outcome });
  }
  const named = body?.name !== undefined || body?.time_zone !== undefined;
  return { results, sessionMoved: named && results[0]?.outcome.ok === true };
}

function latestValues({ reads }: SaveOptions) {
  const settings = reads.settingsStore.getState().resource.data;
  const rows = reads.kpiStore.getState().resource.data?.data ?? [];
  return settings ? valuesOf(settings, rows) : null;
}

async function rereadAll({ reads }: SaveOptions) {
  await Promise.all([
    reads.settingsStore.getState().refresh(),
    reads.kpiStore.getState().refresh(),
  ]);
}

export function useWorkspaceSettingsSave(options: SaveOptions) {
  const { refresh } = useSessionActions();
  const verdicts = useWorkspaceSettingsVerdict(options.api, options.words);
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = async (values: WorkspaceSettingsValues) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    verdicts.clear();
    const { results, sessionMoved } = await runParts(options, values);
    const verdict = verdictOf(results);
    const banner = verdict.kind === "banner" ? verdict.banner : null;
    if (banner === "conflict") await rereadAll(options);
    if (sessionMoved || banner === "forbidden") await refresh();
    running.current = false;
    setBusy(false);
    verdicts.place(verdict, latestValues(options));
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    options.api.form.handleSubmit(run)(event);
  return { busy, banner: verdicts.banner, submit };
}
// J6's save (J6 §7): the settings PATCH then one per changed KPI, /v1/me refreshed after a new name or zone, then the outcome placed.
