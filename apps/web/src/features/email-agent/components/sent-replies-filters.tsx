"use client";

import { FilterBar } from "@/components/ui/filter-bar";
import { replyKindValues } from "@cellscribe/contracts";

import { Button } from "@/components/ui/button";
import { DayFilter } from "@/components/ui/day-filter";
import { FilterMultiSelect } from "@/components/ui/filter-multi-select";
import { FilterSelect } from "@/components/ui/filter-select";
import { fillTemplate, formatDayWithYear, zonedDay } from "@/lib/format";
import type { ZoneClock } from "@/lib/format";
import { RELEASE_VALUES } from "../lib/sent-replies-query";

import type { SentWords } from "../lib/sent-replies-words";

export type SentRepliesFiltersProps = {
  words: SentWords;
  clock: ZoneClock;
  release: string | null;
  kinds: readonly string[];
  day: string | null;
  filtered: boolean;
  showKinds: boolean;
  showExternal: boolean;
  onRelease: (value: string) => void;
  onKind: (value: string) => void;
  onDay: (value: string) => void;
  onClear: () => void;
};

const ALL = "all";

export function SentRepliesFilters(props: SentRepliesFiltersProps) {
  const { words, clock, release, kinds, day, filtered } = props;
  const options = [
    { value: ALL, label: words.release.all },
    ...RELEASE_VALUES.map((value) => ({ value, label: words.release[value] })),
  ];
  const chips = replyKindValues
    .filter((kind) => kind !== "external_reply" || props.showExternal)
    .map((kind) => ({ value: kind, label: words.kindChips[kind] }));
  const text = day ? formatDayWithYear(day) : words.day.any;
  return (
    <FilterBar>
      <FilterSelect
        label={words.release.group}
        options={options}
        value={release ?? ALL}
        onValueChange={(value) => props.onRelease(value === ALL ? "" : value)}
      />
      {props.showKinds ? (
        <FilterMultiSelect
          label={words.kind.group}
          anyLabel={words.release.all}
          options={chips}
          values={kinds}
          onToggle={props.onKind}
        />
      ) : null}
      <div className="flex flex-col gap-field">
        <span className="text-label tracking-label text-text">
          {words.day.label}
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
// F6's filters and "Clear the filters" (F6 §4, §7): the Release and Kind dropdowns (P257) and the Day control "Sent on".
