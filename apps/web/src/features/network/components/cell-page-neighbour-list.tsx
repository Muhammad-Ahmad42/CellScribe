import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { displayName } from "@/lib/format";

import { dayText, fill } from "../lib/cell-page-figures";
import type { CellDetail, CellNeighbours } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageFindings } from "./cell-page-findings";
import { CellPageNeighbourCards } from "./cell-page-neighbour-cards";
import { CellPageNeighbourTable } from "./cell-page-neighbour-table";

type CellPageNeighbourListProps = {
  workspaceId: string;
  cell: CellDetail;
  list: CellNeighbours;
  words: CellPageWords;
};

export function CellPageNeighbourList(props: CellPageNeighbourListProps) {
  const { workspaceId, cell, words, list } = props;
  const day = dayText(list.day ?? cell.as_of_day ?? cell.last_seen);
  const name = displayName(cell.name);
  const title = fill(words.neighbours.title, { day });
  return (
    <div className="flex flex-wrap items-start gap-4">
      <Card
        asChild
        padding="none"
        className="flex min-w-0 grow-2 basis-detail-main flex-col overflow-hidden"
      >
        <section aria-label={title}>
          <CardHead
            title={title}
            className="px-card-inline pt-card-head-start pb-3"
          />
          <div className="max-tablet:hidden">
            <CellPageNeighbourTable
              workspaceId={workspaceId}
              caption={fill(words.neighbours.caption, { cell: name, day })}
              neighbours={list.data}
              words={words}
            />
          </div>
          <div className="tablet:hidden">
            <CellPageNeighbourCards
              workspaceId={workspaceId}
              neighbours={list.data}
              words={words}
            />
          </div>
        </section>
      </Card>
      <div className="flex min-w-0 grow basis-detail-side flex-col gap-4 wide:max-w-detail-side-wide">
        <CellPageFindings
          workspaceId={workspaceId}
          day={day}
          findings={list.findings}
          words={words}
        />
      </div>
    </div>
  );
}
// D5's neighbour list (D5 §4): the day's neighbours as a table or phone cards in the main column, the findings beside them.
