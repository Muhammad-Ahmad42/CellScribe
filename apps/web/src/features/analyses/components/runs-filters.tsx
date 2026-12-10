"use client";

import { runTriggerValues } from "@cellscribe/contracts";

import { Button } from "@/components/ui/button";
import { DayFilter } from "@/components/ui/day-filter";
import { FilterBar } from "@/components/ui/filter-bar";
import { FilterMultiSelect } from "@/components/ui/filter-multi-select";
import { FilterSelect } from "@/components/ui/filter-select";
import { formatDayWithYear, fillTemplate, zonedDay } from "@/lib/format";
import type { ZoneClock } from "@/lib/format";

import type { RunsWords } from "../lib/runs-words";
import type { RunTrigger } from "../schemas/run-parts-schema";

export type RunsFiltersProps = {
  words: RunsWords;
  clock: ZoneClock;
  state: string | null;
  triggers: readonly RunTrigger[];
  day: string | null;
  filtered: boolean;
  onState: (value: string) => void;
  onTrigger: (value: RunTrigger) => void;
  onDay: (value: string) => void;
  onClear: () => void;
};

const STATES = ["all", "running", "done", "failed"] as const;

export function RunsFilters(props: RunsFiltersProps) {
  const { words, clock, state, triggers, day, filtered } = props;
  const states = STATES.map((value) => ({ value, label: words.states[value] }));
  const sources = runTriggerValues.map((value) => ({
    value,
    label: words.triggers[value],
  }));
  const text = day ? formatDayWithYear(day) : words.day.any;
  const toggle = (value: string) => {
    const trigger = runTriggerValues.find((each) => each === value);
    if (trigger) props.onTrigger(trigger);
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
        label={words.triggerLabel}
        anyLabel={words.states.all}
        options={sources}
        values={triggers}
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
// E1's three filters and "Clear the filters" (E1 §4, P257): the State and "How it started" dropdowns and the Day control.
