"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSlot } from "@/components/ui/filter-slot";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/ui/filter-select";
import type { ReadView } from "@/lib/reads";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type { HealthGroupPage } from "../schemas/network-health-schema";

const ALL = "all";

type HealthGroupSelectProps = {
  groups: ReadView<HealthGroupPage>;
  value: string | null;
  words: NetworkHealthWords;
  onChange: (group: string | null) => void;
};

export function HealthGroupSelect(props: HealthGroupSelectProps) {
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
// D6's "Group" filter (D6 §4, §8) as a labelled dropdown (P257): "All groups" then each group; "Couldn't load the groups." with Retry.
