"use client";

import { reportKindValues } from "@cellscribe/contracts";

import { Button } from "@/components/ui/button";
import { DayFilter } from "@/components/ui/day-filter";
import { FilterBar } from "@/components/ui/filter-bar";
import { FilterMultiSelect } from "@/components/ui/filter-multi-select";
import { FilterSelect } from "@/components/ui/filter-select";
import {
  fillTemplate,
  formatDayWithYear,
  zonedDay,
  type ZoneClock,
} from "@/lib/format";

import type { ReportListWords } from "../lib/report-list-words";
import type { ReportKind } from "../schemas/report-schema";

export type ReportsFiltersProps = {
  words: ReportListWords;
  clock: ZoneClock;
  state: string | null;
  kinds: readonly ReportKind[];
  day: string | null;
  filtered: boolean;
  onState: (value: string) => void;
  onKind: (value: ReportKind) => void;
  onDay: (value: string) => void;
  onClear: () => void;
};

const STATES = ["all", "ready", "generating", "failed"] as const;

export function ReportsFilters(props: ReportsFiltersProps) {
  const { words, clock, state, kinds, day, filtered } = props;
  const states = STATES.map((value) => ({
    value,
    label: words.states[value],
  }));
  const kindOptions = reportKindValues.map((value) => ({
    value,
    label: words.kinds[value],
  }));
  const text = day ? formatDayWithYear(day) : words.day.any;
  const toggle = (value: string) => {
    const kind = reportKindValues.find((each) => each === value);
    if (kind) props.onKind(kind);
  };
  return (
    <FilterBar>
      <FilterSelect
        label={words.stateLabel}
        options={states}
        value={state ?? "all"}
        onValueChange={(value) => props.onState(value === "all" ? "" : value)}
      />
      <FilterMultiSelect
        label={words.kindLabel}
        anyLabel={words.states.all}
        options={kindOptions}
        values={kinds}
        onToggle={toggle}
      />
      <div className="flex flex-col gap-field">
        <span className="text-label tracking-label text-text">
          {words.day.group}
        </span>
        <DayFilter
          day={day}
          today={zonedDay(clock.now, clock.zone)}
          text={text}
          groupLabel={words.day.group}
          previousLabel={words.day.previous}
          nextLabel={words.day.next}
          nextReason={words.day.nextReason}
          chooseLabel={fillTemplate(words.day.choose, { day: text })}
          onChange={props.onDay}
        />
      </div>
      {filtered ? (
        <Button kind="tertiary" onClick={props.onClear}>
          {words.clear}
        </Button>
      ) : null}
    </FilterBar>
  );
}
// G1's three filters and "Clear the filters" (G1 §4, P257): the State and Kind dropdowns and the Day control.
