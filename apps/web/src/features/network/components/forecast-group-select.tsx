"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSlot } from "@/components/ui/filter-slot";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/ui/filter-select";
import type { ReadView } from "@/lib/reads";

import type { ForecastWords } from "../lib/forecast-words";
import type { ForecastGroupPage } from "../schemas/forecast-schema";

const ALL = "all";

type ForecastGroupSelectProps = {
  groups: ReadView<ForecastGroupPage>;
  value: string | null;
  words: ForecastWords;
  onChange: (group: string | null) => void;
};

export function ForecastGroupSelect(props: ForecastGroupSelectProps) {
  const { groups, value, words, onChange } = props;
  const failed = groups.resource.status === "error";
  const options = [
    { value: ALL, label: words.allGroups },
    ...(groups.resource.data?.data ?? []).map((group) => ({
      value: group.id,
      label: group.name,
    })),
  ];
  const known = options.some((each) => each.value === value);
  const chosen = known || !groups.resource.data ? value : null;
  return (
    <FilterBar className="max-tablet:w-full">
      <FilterSelect
        label={words.groupLabel}
        options={options}
        value={chosen ?? ALL}
        onValueChange={(next) => onChange(next === ALL ? null : next)}
      />
      {failed ? (
        <FilterSlot className="gap-2 text-meta text-text-muted">
          {words.groupsError}
          <Button kind="tertiary" onClick={groups.retry}>
            {words.retry}
          </Button>
        </FilterSlot>
      ) : null}
    </FilterBar>
  );
}
// D8's "Group" filter (D8 §4, §8) as a labelled dropdown (P257): "All groups" then each group; "Couldn't load the groups." with Retry.
