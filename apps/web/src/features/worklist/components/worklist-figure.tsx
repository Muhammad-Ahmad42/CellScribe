import { fillWords } from "../lib/format-figures";
import type { WorklistRow } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { NowVsNormal } from "./now-vs-normal";

type WorklistFigureProps = { row: WorklistRow; words: WorklistPageWords };

export function WorklistFigure({ row, words }: WorklistFigureProps) {
  const coverage = row.kind === "issue" ? row.coverage : null;
  return (
    <span className="inline-flex flex-col items-end">
      <span>
        <NowVsNormal
          value={row.value}
          normal={row.normal}
          unit={row.kpi.unit}
          missingReason={row.missing_reason?.text ?? null}
          words={words.shared}
        />
      </span>
      {row.value === null && row.missing_reason ? (
        <span aria-hidden="true" className="text-meta text-text-muted">
          {row.missing_reason.text}
        </span>
      ) : null}
      {coverage ? (
        <span className="text-meta text-text-muted">
          {fillWords(words.own.coverage, coverage)}
        </span>
      ) : null}
    </span>
  );
}
// D2's Now vs normal (D2 §4, §8): "51.5% vs 74.5%", a dash with its reason under it, and "21 of 24 h" on a partial day.
