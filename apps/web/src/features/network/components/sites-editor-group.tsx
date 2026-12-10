"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { displayName } from "@/lib/format";

import type { SitesWords } from "../lib/sites-words";
import type { SitesCorrectionValues } from "../schemas/sites-correction-schema";
import type { Group, GroupRef } from "../schemas/sites-schema";

const NONE = "none";

type SitesEditorGroupProps = {
  form: UseFormReturn<SitesCorrectionValues>;
  name: "region_id" | "cluster_id";
  kind: "region" | "cluster";
  label: string;
  groups: readonly Group[];
  current: GroupRef | null;
  words: SitesWords;
};

export function SitesEditorGroup(props: SitesEditorGroupProps) {
  const { form, name, kind, label, words, current } = props;
  const known = props.groups.filter((group) => group.kind === kind);
  const kept =
    current && !known.some((group) => group.id === current.id) ? [current] : [];
  const options = [
    { value: NONE, label: words.editor.noGroup },
    ...[...known, ...kept].map((group) => ({
      value: group.id,
      label: displayName(group.name),
    })),
  ];
  return (
    <Field label={label}>
      {(control) => (
        <Controller
          control={form.control}
          name={name}
          render={({ field }) => (
            <Select
              {...control}
              options={options}
              value={field.value || NONE}
              onValueChange={(value) =>
                field.onChange(value === NONE ? "" : value)
              }
            />
          )}
        />
      )}
    </Field>
  );
}
// J9's region or cluster choice (J9 §6.2; contract: groups are assigned, not made): the workspace's groups of that kind, or none.
