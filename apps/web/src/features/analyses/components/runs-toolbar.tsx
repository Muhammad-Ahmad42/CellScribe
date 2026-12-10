import { fillTemplate, zoneOffset } from "@/lib/format";

import { RunsFilters, type RunsFiltersProps } from "./runs-filters";

type RunsToolbarProps = RunsFiltersProps & { titleId: string };

export function RunsToolbar({ titleId, ...filters }: RunsToolbarProps) {
  const { words, clock } = filters;
  const { zone, now } = clock;
  const hint = fillTemplate(words.hint, {
    zone,
    offset: zoneOffset(zone, now),
  });
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 ps-card-inline pe-4 pt-card-head-start pb-3">
      <span className="flex flex-col">
        <h2 id={titleId} className="text-card-heading">
          {words.heading}
        </h2>
        <span className="text-meta text-text-muted">{hint}</span>
      </span>
      <RunsFilters {...filters} />
    </div>
  );
}
// E1's toolbar (E1 §4): the card title "Runs" over the hint naming the time zone, and the three filters at the end.
