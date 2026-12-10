"use client";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { Resource } from "@/lib/store";

import { useFilterList } from "../hooks/use-filter-lists";
import { fillWords } from "../lib/format-figures";
import type { FiltersWords } from "../lib/filters-words";
import { FiltersListState } from "./filters-list-state";

export const ANY = "any";

const KINDS = ["region", "cluster", "vendor", "custom"] as const;

type Option = { value: string; label: string };

type FiltersFieldSelectProps = {
  workspaceId: string;
  list: "groups" | "kpis";
  words: FiltersWords;
  value: string;
  onChange: (next: string) => void;
};

type Options = {
  resource: Resource<unknown>;
  retry: () => void;
  options: Option[];
  first: string;
};

function useOptions(props: FiltersFieldSelectProps): Options {
  const { workspaceId, list, words } = props;
  const groups = useFilterList(workspaceId, "groups", list === "groups");
  const kpis = useFilterList(workspaceId, "kpis", list === "kpis");
  if (list === "groups") {
    const options = [...(groups.resource.data?.data ?? [])]
      .sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind))
      .map((group) => ({ value: group.id, label: group.name }));
    return { ...groups, options, first: words.own.allGroups };
  }
  const options = (kpis.resource.data?.data ?? []).map((kpi) => ({
    value: kpi.code,
    label: fillWords(words.own.kpiOption, { name: kpi.name, unit: kpi.unit }),
  }));
  return { ...kpis, options, first: words.own.anyKpi };
}

export function FiltersFieldSelect(props: FiltersFieldSelectProps) {
  const { list, words, value, onChange } = props;
  const { resource, retry, options, first } = useOptions(props);
  const name = list === "groups" ? "group" : "kpi";
  return (
    <Field
      label={list === "groups" ? words.own.group : words.own.kpi}
      data-filter-field={name}
    >
      {(control) => (
        <FiltersListState
          list={list}
          resource={resource}
          shape="select"
          words={words}
          onRetry={retry}
        >
          {() => (
            <Select
              {...control}
              below
              value={value || ANY}
              onValueChange={(next) => onChange(next === ANY ? "" : next)}
              options={[{ value: ANY, label: first }, ...options]}
            />
          )}
        </FiltersListState>
      )}
    </Field>
  );
}
// O15's Group and KPI fields (O15 §4): a Select from its list, "All groups" or "Any KPI" first, with the list's own states.
