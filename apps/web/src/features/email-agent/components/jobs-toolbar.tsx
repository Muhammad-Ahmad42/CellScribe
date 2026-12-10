import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSelect } from "@/components/ui/filter-select";
import { fillTemplate, type ZoneClock, zoneOffset } from "@/lib/format";

import type { JobsWords } from "../lib/jobs-words";
import type { JobsSummary } from "../schemas/job-schema";
import type { JobStateFilter } from "../services/jobs-service";

type JobsToolbarProps = {
  words: JobsWords;
  clock: ZoneClock;
  titleId: string;
  hintId: string;
  state: JobStateFilter | null;
  counts: JobsSummary | null;
  onState: (value: string) => void;
};

const STATES = ["all", "running", "waiting", "failed"] as const;

function countOf(value: (typeof STATES)[number], counts: JobsSummary | null) {
  if (!counts) return undefined;
  if (value === "all") return counts.running + counts.waiting + counts.failed;
  return counts[value];
}

export function JobsToolbar(props: JobsToolbarProps) {
  const { words, clock, titleId, hintId, state, counts, onState } = props;
  const { zone, now } = clock;
  const hint = fillTemplate(words.hint, {
    zone,
    offset: zoneOffset(zone, now),
  });
  const options = STATES.map((value) => ({
    value,
    label: words.states[value],
    count: countOf(value, counts),
  }));
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 ps-card-inline pe-4 pt-card-head-start pb-3">
      <span className="flex flex-col">
        <h2 id={titleId} className="text-card-heading">
          {words.heading}
        </h2>
        <span id={hintId} className="text-meta text-text-muted">
          {hint}
        </span>
      </span>
      <FilterBar>
        <FilterSelect
          label={words.stateLabel}
          options={options}
          value={state ?? "all"}
          onValueChange={(value) => onState(value === "all" ? "" : value)}
        />
      </FilterBar>
    </div>
  );
}
// F4's toolbar (F4 §4): the card title "Jobs" over the hint naming the zone, and the state dropdown with its counts at the end (P257).
