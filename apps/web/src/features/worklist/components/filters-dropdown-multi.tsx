"use client";

import { severityValues } from "@cellscribe/contracts";

import type { Resource } from "@/lib/store";
import { FilterMultiSelect } from "@/components/ui/filter-multi-select";

import { useFilterList } from "../hooks/use-filter-lists";
import type { FiltersWords } from "../lib/filters-words";
import { FiltersListState } from "./filters-list-state";

type Which = "bands" | "causes" | "severity";

type FiltersDropdownMultiProps = {
  workspaceId: string;
  which: Which;
  words: FiltersWords;
  values: readonly string[];
  onToggle: (value: string) => void;
};

const LABEL = { bands: "band", causes: "cause", severity: "severity" } as const;

function useChoices({ workspaceId, which, words }: FiltersDropdownMultiProps) {
  const bands = useFilterList(workspaceId, "bands", which === "bands");
  const causes = useFilterList(workspaceId, "causes", which === "causes");
  if (which === "bands") {
    const options = (bands.resource.data?.data ?? []).map((band) => ({
      value: band,
      label: band,
    }));
    return { read: bands, options };
  }
  if (which === "causes") {
    const families = causes.resource.data?.data ?? [];
    const options = families.flatMap((family) =>
      family.causes.map((cause) => ({ value: cause.code, label: cause.name })),
    );
    return { read: causes, options };
  }
  const options = severityValues.map((value) => ({
    value,
    label: words.shared.severity[value],
  }));
  return { read: null, options };
}

export function FiltersDropdownMulti(props: FiltersDropdownMultiProps) {
  const { which, words, values, onToggle } = props;
  const { read, options } = useChoices(props);
  const select = (
    <FilterMultiSelect
      label={words.own[LABEL[which]]}
      anyLabel={words.own.any}
      options={options}
      values={values}
      onToggle={onToggle}
    />
  );
  if (!read || which === "severity") return select;
  return (
    <FiltersListState
      list={which}
      resource={read.resource as Resource<unknown>}
      shape="select"
      words={words}
      onRetry={read.retry}
    >
      {() => select}
    </FiltersListState>
  );
}
// O15's Band, Severity and Likely cause as labelled dropdowns in the opener's toolbar (P257): checked lists, "Any" when none is chosen.
