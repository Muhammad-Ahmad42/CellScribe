"use client";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { WorkspaceSettingsForm } from "../hooks/use-workspace-settings-form";
import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import type { SettingsProblem } from "../schemas/workspace-settings-rules";

type TextPath =
  | "name"
  | "operator_name"
  | "region"
  | "data_health_threshold"
  | "stale_after_hours";

type WorkspaceSettingsTextFieldProps = {
  api: WorkspaceSettingsForm;
  path: TextPath;
  label: string;
  help: string;
  readOnly: boolean;
  problems: WorkspaceSettingsWords["problems"];
  numeric?: boolean;
};

export function problemText(
  message: string | undefined,
  problems: WorkspaceSettingsWords["problems"],
): string | undefined {
  if (!message) return undefined;
  const known: Record<SettingsProblem, string> = problems;
  return known[message as SettingsProblem] ?? message;
}

export function WorkspaceSettingsTextField(
  props: WorkspaceSettingsTextFieldProps,
) {
  const { api, path, label, help, readOnly, problems, numeric } = props;
  const message = api.form.formState.errors[path]?.message;
  return (
    <Field label={label} help={help} error={problemText(message, problems)}>
      {(control) => (
        <Input
          {...control}
          {...api.form.register(path)}
          readOnly={readOnly}
          inputMode={numeric ? "numeric" : undefined}
          className={numeric ? "tabular-nums" : undefined}
        />
      )}
    </Field>
  );
}
// One of J6's text fields (J6 §4, §6): a labelled Input in React Hook Form, its help line or its message, read only when it may not change.
