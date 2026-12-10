import Link from "next/link";

import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { TextLink } from "@/components/ui/text-link";
import { displayName, formatCount } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { fill, pairText } from "../lib/cell-page-figures";
import type { CellNeighbour } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageStatePill } from "./cell-page-state-pill";

type CellPageNeighbourTableProps = {
  workspaceId: string;
  caption: string;
  neighbours: CellNeighbour[];
  words: CellPageWords;
};

export const handoverText = (each: CellNeighbour, words: CellPageWords) =>
  each.handover
    ? pairText(each.handover.value, each.handover.normal, "%", words)
    : words.dash;

export const attemptsText = (each: CellNeighbour, words: CellPageWords) =>
  each.handover?.attempts == null
    ? words.dash
    : fill(words.neighbours.attemptsCount, {
        count: formatCount(each.handover.attempts),
      });

export function CellPageNeighbourTable(props: CellPageNeighbourTableProps) {
  const { workspaceId, caption, neighbours, words } = props;
  const own = words.neighbours;
  const columns = [
    own.neighbour,
    own.site,
    own.state,
    own.handover,
    own.attempts,
  ];
  return (
    <Table
      framed={false}
      stickyHead
      caption={caption}
      head={columns.map((column, index) => (
        <TableHeadCell key={column} numeric={index > 2}>
          {column}
        </TableHeadCell>
      ))}
    >
      {neighbours.map((each) => (
        <TableRow key={each.cell.id}>
          <TableCell header>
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
          </TableCell>
          <TableCell>{each.site ?? words.dash}</TableCell>
          <TableCell>
            <CellPageStatePill
              state={each.state}
              words={words.states}
              size="sm"
            />
          </TableCell>
          <TableCell numeric>{handoverText(each, words)}</TableCell>
          <TableCell numeric>
            {each.handover?.attempts == null
              ? words.dash
              : formatCount(each.handover.attempts)}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// D5's neighbours as a table (D5 §4, §8): each a link to its cell page, its site, state in words, handover success and attempts.
