import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { VisitsFormWords } from "../lib/visits-form-words";
import { placeOf } from "../lib/visits-points";
import type { TestPoint } from "../schemas/visits-schema";

type VisitsTestPointsTableProps = {
  points: readonly TestPoint[];
  words: VisitsFormWords;
};

export function VisitsTestPointsTable({
  points,
  words,
}: VisitsTestPointsTableProps) {
  const { headers, caption } = words.points;
  const head = (
    <>
      <TableHeadCell>{headers.point}</TableHeadCell>
      <TableHeadCell>{headers.cell}</TableHeadCell>
      <TableHeadCell>{headers.place}</TableHeadCell>
    </>
  );
  return (
    <Table
      density="compact"
      caption={<VisuallyHidden>{caption}</VisuallyHidden>}
      head={head}
    >
      {points.map((point) => (
        <TableRow key={point.id}>
          <TableCell header>{point.name}</TableCell>
          <TableCell>{point.near_cell.name}</TableCell>
          <TableCell className="tabular-nums">{placeOf(point)}</TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// The proposed test points as a compact table (K13 §4, §8): the point, the cell it is near and its place in degrees.
