"use client";

import { dayClasses } from "@/components/data-viz/heatmap";

import { rowSentence, squareTitle } from "../lib/network-health-text";
import { kitDay } from "../lib/network-health-view";
import { HeatmapRowName, type HeatmapRowNameProps } from "./heatmap-row-name";

const COLUMNS: Record<number, string> = {
  7: "grid-cols-7",
  14: "grid-cols-14",
  28: "grid-cols-28",
};

export function HeatmapRow(props: HeatmapRowNameProps) {
  const { row, words } = props;
  return (
    <div className="flex items-center gap-heatmap" data-heatmap-row={row.id}>
      <div className="w-heatmap-label shrink-0">
        <HeatmapRowName {...props} />
      </div>
      <div
        role="img"
        aria-label={rowSentence(row, words)}
        className={`grid grow gap-heatmap ${COLUMNS[row.squares.length] ?? "grid-cols-14"}`}
      >
        {row.squares.map((square) => (
          <span
            key={square.day}
            title={squareTitle(square, words)}
            className={dayClasses(kitDay(square))}
          />
        ))}
      </div>
    </div>
  );
}
// A heatmap row (D6 §4, §12): its name as a button or a link, and its squares as one image with a sentence.
