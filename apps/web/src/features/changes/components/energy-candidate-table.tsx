import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";

import type { EnergyWords } from "../lib/energy-words";
import type { EnergyCandidate, EnergySort } from "../schemas/energy-schema";
import { EnergyCandidateRow } from "./energy-candidate-row";

export type EnergyListProps = {
  rows: readonly EnergyCandidate[];
  selected: string | null;
  zone: string;
  words: EnergyWords;
  onChoose: (id: string) => void;
  onOpen: (proposalId: string) => void;
};

type EnergyCandidateTableProps = EnergyListProps & {
  sort: EnergySort;
  onSort: () => void;
};

export function EnergyCandidateTable(props: EnergyCandidateTableProps) {
  const { rows, selected, words, sort, onSort } = props;
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell
        className="ps-card-inline"
        sort={sort === "cell" ? "ascending" : "descending"}
        onSort={onSort}
      >
        {columns.cell}
      </TableHeadCell>
      <TableHeadCell>{columns.window}</TableHeadCell>
      <TableHeadCell>{columns.candidate}</TableHeadCell>
      <TableHeadCell>{columns.guardrails}</TableHeadCell>
      <TableHeadCell className="pe-card-inline">
        <span className="sr-only">{columns.action}</span>
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      minWidth="card-table"
      caption={words.caption}
      head={head}
      className="max-tablet:hidden"
    >
      {rows.map((row) => (
        <EnergyCandidateRow
          key={row.id}
          {...props}
          row={row}
          selected={row.id === selected}
        />
      ))}
    </Table>
  );
}
// D13's table (D13 §4): cell and site, window, candidate, guardrails and the action, sorted by cell name; hidden on a phone.
