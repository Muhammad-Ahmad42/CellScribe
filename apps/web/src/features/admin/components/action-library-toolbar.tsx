"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSlot } from "@/components/ui/filter-slot";
import { useId } from "react";

import { FilterSelect } from "@/components/ui/filter-select";
import { Switch } from "@/components/ui/switch";
import { fillTemplate } from "@/lib/format";

import type { FamilyCount } from "../lib/action-library-view";
import type { ActionLibraryWords } from "../lib/action-library-words";

type ToolbarProps = {
  counts: FamilyCount[];
  family: string | null;
  retired: boolean;
  words: ActionLibraryWords["toolbar"];
  onFamily: (family: string | null) => void;
  onRetired: (on: boolean) => void;
};

const ALL = "all";

export function ActionLibraryToolbar(props: ToolbarProps) {
  const { counts, family, retired, words, onFamily, onRetired } = props;
  const switchId = useId();
  const total = counts.reduce((sum, each) => sum + each.count, 0);
  const options = [
    { value: ALL, label: fillTemplate(words.all, { count: total }) },
    ...counts.map(({ code, name, count }) => ({
      value: code,
      label: fillTemplate(words.family, { family: name, count }),
    })),
  ];
  return (
    <FilterBar>
      <FilterSelect
        label={words.families}
        options={options}
        value={family ?? ALL}
        onValueChange={(value) => onFamily(value === ALL ? null : value)}
        className="max-tablet:w-full"
      />
      <FilterSlot className="ms-auto gap-2 max-tablet:ms-0 max-tablet:w-full">
        <Switch id={switchId} checked={retired} onCheckedChange={onRetired} />
        <label htmlFor={switchId} className="text-secondary">
          {words.retired}
        </label>
      </FilterSlot>
    </FilterBar>
  );
}
// J13's toolbar (J13 §4, §7, P257): the cause-family dropdown with counts, then the Switch "Show retired actions" at the end.
