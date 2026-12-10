import type { HTMLAttributes } from "react";

import { mergeClasses } from "@/lib/styling/variants";

export type LegendItem = { key: string; mark: string; label: string };

type ChartLegendProps = HTMLAttributes<HTMLUListElement> & {
  items: LegendItem[];
};

export function ChartLegend({ items, className, ...rest }: ChartLegendProps) {
  return (
    <ul
      className={mergeClasses(
        "flex flex-wrap items-center gap-y-wrap-row text-meta text-text-muted",
        className,
      )}
      {...rest}
    >
      {items.map(({ key, mark, label }) => (
        <li key={key} className="inline-flex items-center gap-inline-mark">
          <span aria-hidden="true" className={mergeClasses("block", mark)} />
          {label}
        </li>
      ))}
    </ul>
  );
}
// A chart legend (D1, D4): marks drawn by the caller's token classes beside their words, wrapping in rows 6 apart.
