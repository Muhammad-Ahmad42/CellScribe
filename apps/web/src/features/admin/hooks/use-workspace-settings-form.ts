"use client";

import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import {
  sameValues,
  valuesOf,
  type WorkspaceSettingsValues,
} from "../schemas/workspace-settings-form-schema";
import { workspaceSettingsRules } from "../schemas/workspace-settings-rules";
import type {
  KpiSetting,
  WorkspaceSettings,
} from "../schemas/workspace-settings-schema";

const NO_ROWS: readonly KpiSetting[] = [];

export function useWorkspaceSettingsForm(
  settings: WorkspaceSettings,
  rows: readonly KpiSetting[] | null,
) {
  const kpis = rows ?? NO_ROWS;
  const baseline = useMemo(() => valuesOf(settings, kpis), [settings, kpis]);
  const rules = useMemo(() => workspaceSettingsRules(kpis), [kpis]);
  const form = useForm<WorkspaceSettingsValues>({
    resolver: zodResolver(rules),
    defaultValues: baseline,
    reValidateMode: "onSubmit",
  });
  useEffect(() => {
    form.reset(baseline, { keepDirtyValues: true });
  }, [form, baseline]);
  const watched = useWatch({ control: form.control });
  const values: WorkspaceSettingsValues = {
    ...baseline,
    ...watched,
    kpis: baseline.kpis.map((row, index) => ({
      ...row,
      ...watched.kpis?.[index],
    })),
  };
  const dirty = !sameValues(values, baseline);
  useUnsaved(dirty);
  const zoneChanged = values.time_zone !== settings.time_zone;
  return { form, values, dirty, zoneChanged, rows: kpis };
}

export type WorkspaceSettingsForm = ReturnType<typeof useWorkspaceSettingsForm>;
// J6's form in React Hook Form (J6 §6, §7): the saved values first, untouched fields following a reread, the guard while it differs.
