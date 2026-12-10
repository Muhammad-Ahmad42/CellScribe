"use client";

import type { Resource } from "@/lib/store";
import { FilterSelect } from "@/components/ui/filter-select";

import { useFilterList } from "../hooks/use-filter-lists";
import type { FiltersWords } from "../lib/filters-words";
import { fillWords } from "../lib/format-figures";
import { FiltersListState } from "./filters-list-state";

const ANY = "any";
const KINDS = ["region", "cluster", "vendor", "custom"] as const;

type FiltersDropdownSelectProps = {
  workspaceId: string;
  list: "groups" | "kpis";
  words: FiltersWords;
  value: string;
  onChange: (next: string) => void;
};

function useChoices(props: FiltersDropdownSelectProps) {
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

export function FiltersDropdownSelect(props: FiltersDropdownSelectProps) {
  const { list, words, value, onChange } = props;
  const { retry, options, first, ...rest } = useChoices(props);
  const resource: Resource<unknown> = rest.resource;
  return (
    <FiltersListState
      list={list}
      resource={resource}
      shape="select"
      words={words}
      onRetry={retry}
    >
      {() => (
        <FilterSelect
          label={list === "groups" ? words.own.group : words.own.kpi}
          options={[{ value: ANY, label: first }, ...options]}
          value={value || ANY}
          onValueChange={(next) => onChange(next === ANY ? "" : next)}
        />
      )}
    </FiltersListState>
  );
}
// O15's Group and KPI as labelled dropdowns in the opener's toolbar (P257): one choice from the list, "All groups" or "Any KPI" first.
