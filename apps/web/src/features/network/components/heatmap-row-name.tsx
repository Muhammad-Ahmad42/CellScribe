"use client";

import Link from "next/link";

import { fillTemplate } from "@/lib/format";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type { HeatmapRowData } from "../schemas/network-health-schema";

export type HeatmapRowNameProps = {
  row: HeatmapRowData;
  words: NetworkHealthWords;
  cellHref: (cellId: number) => string;
  onPickGroup: (groupId: string) => void;
};

const NAME =
  "block w-full truncate rounded-sm text-start text-meta-inline text-primary-text min-h-6 leading-6 hover:underline focus-visible:focus-ring pointer-coarse:min-h-control-touch pointer-coarse:leading-control-touch";

export function HeatmapRowName(props: HeatmapRowNameProps) {
  const { row, words, cellHref, onPickGroup } = props;
  const { heatmap } = words;
  if (row.kind === "group") {
    return (
      <button
        type="button"
        title={row.name}
        aria-label={fillTemplate(heatmap.pickGroup, { group: row.name })}
        className={NAME}
        onClick={() => onPickGroup(row.id)}
      >
        {row.name}
      </button>
    );
  }
  return (
    <Link
      href={cellHref(row.id)}
      title={row.name}
      aria-label={fillTemplate(heatmap.openCell, { cell: row.name })}
      className={NAME}
    >
      {row.name}
    </Link>
  );
}
// A heatmap row's name (D6 §7, §12): a button "Show the cells in {group}" for a group, a link "Open {cell}" to D5 for a cell.
