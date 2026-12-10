"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSelect } from "@/components/ui/filter-select";

import type { ApprovalWords } from "../lib/approval-words";
import type {
  ApprovalsSummary,
  ApprovalSubjectType,
} from "../schemas/approval-schema";
import { ChipsSkeleton } from "./chips-skeleton";

type ApprovalTypeChipsProps = {
  words: ApprovalWords;
  summary: ApprovalsSummary | null;
  type: ApprovalSubjectType | null;
  onType: (type: ApprovalSubjectType | null) => void;
};

const ALL = "all";

export function ApprovalTypeChips({
  words,
  summary,
  type,
  onType,
}: ApprovalTypeChipsProps) {
  if (!summary) return <ChipsSkeleton />;
  const options = [
    { value: ALL, label: words.chips.all },
    ...summary.by_type.map(({ subject_type, count }) => ({
      value: subject_type,
      label: words.types[subject_type].many,
      count,
    })),
  ];
  const choose = (value: string) =>
    onType(
      summary.by_type.find((each) => each.subject_type === value)
        ?.subject_type ?? null,
    );
  return (
    <FilterBar>
      <FilterSelect
        label={words.chips.label}
        options={options}
        value={type ?? ALL}
        onValueChange={choose}
      />
    </FilterBar>
  );
}
// E7's type filter (E7 §7, §12, P257): a labelled dropdown with all types first and one per type with its count.
