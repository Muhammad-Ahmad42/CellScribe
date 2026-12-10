import { fillTemplate, zoneOffset } from "@/lib/format";

import { EmailsFilters, type EmailsFiltersProps } from "./emails-filters";

type EmailsToolbarProps = EmailsFiltersProps & { titleId: string };

export function EmailsToolbar({ titleId, ...filters }: EmailsToolbarProps) {
  const { words, clock } = filters;
  const { zone, now } = clock;
  const hint = fillTemplate(words.hint, {
    zone,
    offset: zoneOffset(zone, now),
  });
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 ps-card-inline pe-4 pt-card-head-start pb-3 max-tablet:flex-col max-tablet:items-stretch">
      <span className="flex flex-col">
        <h2 id={titleId} className="text-card-heading">
          {words.heading}
        </h2>
        <span className="text-meta text-text-muted">{hint}</span>
      </span>
      <EmailsFilters {...filters} />
    </div>
  );
}
// F2's toolbar (F2 §4): the card title "Emails" over the hint naming the time zone, and the three filters at the end.
