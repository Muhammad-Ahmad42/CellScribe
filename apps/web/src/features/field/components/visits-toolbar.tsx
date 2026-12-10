"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { Button } from "@/components/ui/button";
import { DayFilter } from "@/components/ui/day-filter";
import { FilterSelect } from "@/components/ui/filter-select";
import { fillTemplate, zonedDay, type ZoneClock } from "@/lib/format";

import { dayLabel, UNASSIGNED_KEY } from "../lib/visits-view";
import type { VisitsWords } from "../lib/visits-words";
import type { VisitCounts, VisitPerson } from "../schemas/visits-schema";

export type VisitsToolbarProps = {
  words: VisitsWords;
  clock: ZoneClock;
  day: string;
  person: string | null;
  state: string | null;
  counts: VisitCounts | null;
  people: readonly VisitPerson[] | null;
  filtered: boolean;
  onDay: (day: string) => void;
  onPerson: (value: string) => void;
  onState: (value: string) => void;
  onClear: () => void;
};

const STATES = [
  "all",
  "not_assigned",
  "assigned",
  "in_progress",
  "done",
] as const;

export function VisitsToolbar(props: VisitsToolbarProps) {
  const { words, clock, day, counts, people, filtered } = props;
  const text = dayLabel(day);
  const states = STATES.map((value) => ({
    value,
    label: words.states[value],
    count: counts ? counts[value === "all" ? "all" : value] : undefined,
  }));
  const choices = people
    ? [
        { value: "all", label: words.filters.allPeople },
        { value: UNASSIGNED_KEY, label: words.filters.unassigned },
        ...people.map(({ id, name }) => ({ value: id, label: name })),
      ]
    : null;
  return (
    <FilterBar>
      <div className="flex flex-col gap-field">
        <span className="text-label tracking-label text-text">
          {words.day.group}
        </span>
        <DayFilter
          allowFuture
          day={day}
          today={zonedDay(clock.now, clock.zone)}
          text={text}
          groupLabel={words.day.group}
          previousLabel={words.day.previous}
          nextLabel={words.day.next}
          chooseLabel={fillTemplate(words.day.choose, { day: text })}
          onChange={props.onDay}
        />
      </div>
      {choices ? (
        <FilterSelect
          label={words.filters.person}
          options={choices}
          value={props.person ?? "all"}
          onValueChange={(value) =>
            props.onPerson(value === "all" ? "" : value)
          }
        />
      ) : null}
      <FilterSelect
        label={words.filters.state}
        options={states}
        value={props.state ?? "all"}
        onValueChange={(value) => props.onState(value === "all" ? "" : value)}
      />
      {filtered ? (
        <Button kind="tertiary" onClick={props.onClear}>
          {words.filters.clear}
        </Button>
      ) : null}
    </FilterBar>
  );
}
// K13's toolbar (K13 §4, P257): the Day control, the Engineer and State dropdowns with counts, and "Show all visits" when filtered.
