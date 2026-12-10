import type { ReactNode } from "react";

import type { ForecastWords } from "../lib/forecast-words";

type ForecastToolbarProps = {
  titleId: string;
  words: ForecastWords;
  children: ReactNode;
};

export function ForecastToolbar({
  titleId,
  words,
  children,
}: ForecastToolbarProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 ps-card-inline pe-4 pt-card-head-start pb-3 max-tablet:px-4">
      <span className="flex flex-col">
        <h2 id={titleId} className="text-card-heading">
          {words.heading}
        </h2>
        <span className="text-meta text-text-muted">{words.hint}</span>
      </span>
      {children}
    </div>
  );
}
// D8's table toolbar (D8 §4): "Cells by weeks until congestion" over its hint, and the "Group" select at the end, full width on a phone.
