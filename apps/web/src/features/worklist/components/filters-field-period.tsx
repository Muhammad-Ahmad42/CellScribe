import { useId } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";

import { dayText, fillWords } from "../lib/format-figures";
import type { FiltersWords } from "../lib/filters-words";
import {
  type IssueFiltersDraft,
  PERIODS,
} from "../schemas/issue-filters-schema";

type Period = IssueFiltersDraft["period"];

type FiltersFieldPeriodProps = {
  words: FiltersWords;
  day: string | null;
  value: Period;
  onChange: (next: Period) => void;
};

const isPeriod = (value: string): value is Period =>
  PERIODS.some((period) => period === value);

export function FiltersFieldPeriod(props: FiltersFieldPeriodProps) {
  const { words, day, value, onChange } = props;
  const id = useId();
  return (
    <div data-filter-field="period" className="flex flex-col gap-field">
      <span id={`${id}-label`} className="text-label tracking-label text-text">
        {words.own.period}
      </span>
      <SegmentedControl
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help`}
        className="self-start"
        value={value}
        onChange={(next) => isPeriod(next) && onChange(next)}
        options={PERIODS.map((period) => ({
          value: period,
          label: words.own.periods[period],
        }))}
      />
      <span id={`${id}-help`} className="text-meta text-text-muted">
        {fillWords(words.own.periodHelp, { day: day ? dayText(day) : "" })}
      </span>
    </div>
  );
}
// O15's Period field on D6 (O15 §4): 7, 14 or 28 days as a SegmentedControl named "Period", with its help naming the map's day.
