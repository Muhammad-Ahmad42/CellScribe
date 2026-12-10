"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { useState } from "react";

import { FilterSelect } from "@/components/ui/filter-select";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import { SORTS } from "../lib/team-workload-sorts";
import type { TeamWorkloadWords } from "../lib/team-workload-words";
import type { WorkloadSort } from "../schemas/team-workload-schema";

type SortProps = {
  value: NonNullable<WorkloadSort>;
  words: TeamWorkloadWords;
  onChange: (sort: NonNullable<WorkloadSort>) => void;
};

export function TeamWorkloadSort({ value, words, onChange }: SortProps) {
  const [said, setSaid] = useState("");
  const options = SORTS.map((sort) => ({
    value: sort,
    label: words.sort.options[sort] ?? sort,
  }));
  return (
    <>
      <FilterBar>
        <FilterSelect
          label={words.sort.label}
          options={options}
          value={value}
          onValueChange={(next) => {
            const sort = SORTS.find((one) => one === next);
            if (!sort) return;
            onChange(sort);
            setSaid(
              fillTemplate(words.sort.live, {
                column: words.sort.options[sort] ?? sort,
              }),
            );
          }}
        />
      </FilterBar>
      <VisuallyHidden role="status" aria-live="polite">
        {said}
      </VisuallyHidden>
    </>
  );
}
// The sort of the People table (H2 §7): a labelled dropdown of one column and direction, with the choice said in a polite live region.
