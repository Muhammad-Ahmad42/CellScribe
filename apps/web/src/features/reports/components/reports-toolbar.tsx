import { fillTemplate, zoneOffset } from "@/lib/format";

import { ReportsFilters, type ReportsFiltersProps } from "./reports-filters";

type ReportsToolbarProps = ReportsFiltersProps & { titleId: string };

export function ReportsToolbar({ titleId, ...filters }: ReportsToolbarProps) {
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
      <ReportsFilters {...filters} />
    </div>
  );
}
// G1's toolbar (G1 §4): the card title "All reports" over the hint naming the time zone, and the three filters at the end.
