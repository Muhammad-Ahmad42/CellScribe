import { fillTemplate, zoneOffset } from "@/lib/format";

import {
  SentRepliesFilters,
  type SentRepliesFiltersProps,
} from "./sent-replies-filters";

type SentRepliesToolbarProps = SentRepliesFiltersProps & { titleId: string };

export function SentRepliesToolbar(props: SentRepliesToolbarProps) {
  const { titleId, words, clock, ...filters } = props;
  const hint = fillTemplate(words.hint, {
    zone: clock.zone,
    offset: zoneOffset(clock.zone, clock.now),
  });
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 ps-card-inline pe-4 pt-card-head-start pb-3 max-tablet:flex-col max-tablet:items-stretch">
      <span className="flex flex-col">
        <h2 id={titleId} className="text-card-heading">
          {words.heading}
        </h2>
        <span className="text-meta text-text-muted">{hint}</span>
      </span>
      <SentRepliesFilters {...{ words, clock }} {...filters} />
    </div>
  );
}
// F6's toolbar (F6 §4): the card title "Replies" over the hint naming the time zone, and the filters at the end.
