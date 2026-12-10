"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { emailStateValues, emailTypeValues } from "@cellscribe/contracts";

import { Button } from "@/components/ui/button";
import { DayFilter } from "@/components/ui/day-filter";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { fillTemplate, formatDayWithYear, zonedDay } from "@/lib/format";
import type { ZoneClock } from "@/lib/format";

import type { EmailsWords } from "../lib/emails-words";

export type EmailsFiltersProps = {
  words: EmailsWords;
  clock: ZoneClock;
  type: string | null;
  state: string | null;
  day: string | null;
  filtered: boolean;
  onType: (value: string) => void;
  onState: (value: string) => void;
  onDay: (value: string) => void;
  onClear: () => void;
};

const ALL = "all";

export function EmailsFilters(props: EmailsFiltersProps) {
  const { words, clock, type, state, day, filtered } = props;
  const types = [
    { value: ALL, label: words.allTypes },
    ...emailTypeValues.map((value) => ({ value, label: words.types[value] })),
  ];
  const states = [
    { value: ALL, label: words.allStates },
    ...emailStateValues.map((value) => ({ value, label: words.states[value] })),
  ];
  const text = day ? formatDayWithYear(day) : words.day.any;
  const pick = (change: (value: string) => void) => (value: string) =>
    change(value === ALL ? "" : value);
  return (
    <FilterBar>
      <Field label={words.typeLabel}>
        {(control) => (
          <Select
            {...control}
            options={types}
            value={type ?? ALL}
            onValueChange={pick(props.onType)}
          />
        )}
      </Field>
      <Field label={words.stateLabel}>
        {(control) => (
          <Select
            {...control}
            options={states}
            value={state ?? ALL}
            onValueChange={pick(props.onState)}
          />
        )}
      </Field>
      <div className="flex flex-col gap-field">
        <span className="text-label tracking-label text-text">
          {words.dayLabel}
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
// F2's three filters and "Clear the filters" (F2 §4, §7): the Type and State selects and the Day control "Received on".
