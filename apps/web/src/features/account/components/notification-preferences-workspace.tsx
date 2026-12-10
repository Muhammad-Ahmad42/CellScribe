"use client";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { MeWorkspace } from "@/lib/session";

type NotificationPreferencesWorkspaceProps = {
  label: string;
  workspaces: readonly MeWorkspace[];
  chosen: MeWorkspace;
  onChoose: (id: string) => void;
};

export function NotificationPreferencesWorkspace(
  props: NotificationPreferencesWorkspaceProps,
) {
  const { label, workspaces, chosen, onChoose } = props;
  if (workspaces.length < 2) return null;
  const options = workspaces.map(({ id, name }) => ({
    value: id,
    label: name,
  }));
  return (
    <Field label={label} className="w-full tablet:max-w-sign-in-card">
      {(control) => (
        <Select
          {...control}
          below
          options={options}
          value={chosen.id}
          onValueChange={onChoose}
        />
      )}
    </Field>
  );
}
// J2's Workspace field (J2 §4): a Select of the person's workspaces, the last one first, shown only with two or more.
