"use client";

import { fillTemplate, formatDayWithYear } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type {
  HealthMoreState,
  HeatmapList,
} from "../store/network-health-store";
import { HealthFooter } from "./health-footer";
import { HeatmapGrid } from "./heatmap-grid";
import { HeatmapTable } from "./heatmap-table";

type HeatmapBodyProps = {
  workspaceId: string;
  list: HeatmapList;
  table: boolean;
  words: NetworkHealthWords;
  more: HealthMoreState;
  onPickGroup: (groupId: string) => void;
  onMore: () => void;
};

export function HeatmapBody(props: HeatmapBodyProps) {
  const { workspaceId, list, table, words, more } = props;
  const { foot } = words.heatmap;
  const cells = list.group !== null;
  const day = formatDayWithYear(list.to ?? "");
  const cellHref = (cellId: number) =>
    hrefFor("network.cell", { workspaceId, cellId: String(cellId) });
  const caption = cells
    ? fillTemplate(words.table.captionCells, {
        group: list.group?.name ?? "",
        day,
      })
    : fillTemplate(words.table.captionGroups, { day });
  const hasMore = Boolean(list.next_cursor);
  return (
    <>
      {table ? (
        <HeatmapTable
          rows={list.rows}
          days={list.days}
          {...{ caption, cells, words }}
        />
      ) : (
        <HeatmapGrid
          rows={list.rows}
          days={list.days}
          words={words}
          cellHref={cellHref}
          onPickGroup={props.onPickGroup}
        />
      )}
      {cells || hasMore ? (
        <HealthFooter
          showing={fillTemplate(cells ? foot.showing : foot.showingGroups, {
            shown: list.rows.length,
            total: list.total,
          })}
          words={foot}
          {...{ more, hasMore }}
          onMore={props.onMore}
        />
      ) : null}
    </>
  );
}
// The heatmap card's body (D6 §4): the grid or the table, and the footer "Showing {shown} of {total} cells" with "Show more".
