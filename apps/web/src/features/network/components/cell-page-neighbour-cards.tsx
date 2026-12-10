import Link from "next/link";

import { TextLink } from "@/components/ui/text-link";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { CellNeighbour } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { attemptsText, handoverText } from "./cell-page-neighbour-table";
import { CellPageStatePill } from "./cell-page-state-pill";

type CellPageNeighbourCardsProps = {
  workspaceId: string;
  neighbours: CellNeighbour[];
  words: CellPageWords;
};

export function CellPageNeighbourCards(props: CellPageNeighbourCardsProps) {
  const { workspaceId, neighbours, words } = props;
  return (
    <ul className="flex flex-col divide-y divide-border">
      {neighbours.map((each) => (
        <li
          key={each.cell.id}
          className="flex flex-col gap-1 px-card-inline py-3"
        >
          <span className="flex items-center justify-between gap-2">
            <TextLink asChild>
              <Link
                href={hrefFor("network.cell", {
                  workspaceId,
                  cellId: String(each.cell.id),
                })}
              >
                {displayName(each.cell.name)}
              </Link>
            </TextLink>
            <CellPageStatePill
              state={each.state}
              words={words.states}
              size="sm"
            />
          </span>
          <span className="text-meta text-text-muted tabular-nums">
            {[handoverText(each, words), attemptsText(each, words)].join(" · ")}
          </span>
        </li>
      ))}
    </ul>
  );
}
// D5's neighbours on phones (D5 §10): one card each, its name and state pill, then "{handover} · {attempts}".
