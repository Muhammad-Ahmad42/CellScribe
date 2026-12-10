import { fillTemplate, formatFigure, formatShortDay } from "@/lib/format";

import type { ComplaintWords } from "../lib/complaints-words";
import type { ComplaintCell } from "../schemas/complaint-schema";
import { CellResultPill } from "./cell-result-pill";

type ServingCellRowProps = { cell: ComplaintCell; words: ComplaintWords };

type Figure = NonNullable<ComplaintCell["figures"]>[number];

function figureValue(figure: Figure, words: ComplaintWords) {
  if (figure.value === null) return words.dash;
  const value = formatFigure(figure.value, figure.unit);
  if (figure.normal === null) return value;
  const normal = formatFigure(figure.normal, figure.unit);
  return fillTemplate(words.view.cells.against, { value, normal });
}

export function ServingCellRow({ cell, words }: ServingCellRowProps) {
  const { cells } = words.view;
  return (
    <li className="flex flex-col gap-1 border-t border-border py-3 first:border-t-0 first:pt-0">
      <div className="flex items-start justify-between gap-3">
        <span className="flex min-w-0 flex-col">
          <span className="font-medium wrap-anywhere">{cell.name}</span>
          <span className="text-meta text-text-muted">{cell.site_label}</span>
        </span>
        <CellResultPill result={cell.result} words={words} />
      </div>
      <span className="text-secondary text-text-muted">
        {cell.result === "no_data" ? `${words.dash} ` : null}
        {cell.result_label}
      </span>
      {(cell.figures ?? []).map((figure) => (
        <div
          key={`${figure.kpi_name}-${figure.day}`}
          className="flex flex-wrap justify-between gap-x-3 text-secondary tabular-nums"
        >
          <span className="text-text-muted">
            {fillTemplate(cells.figure, {
              kpi: figure.kpi_name,
              day: formatShortDay(figure.day),
            })}
          </span>
          <span>{figureValue(figure, words)}</span>
        </div>
      ))}
    </li>
  );
}
// One serving cell (F8 §4.2): its name over site and sector, its result Pill and line, and its KPI figures with units when it has them.
