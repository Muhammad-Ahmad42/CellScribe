import type { ComponentProps } from "react";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { CellView } from "../lib/load-health-cell-view";
import { LoadHealthCellCheck } from "./load-health-cell-check";

type LoadHealthCellRowProps = {
  cell: CellView;
  check: Omit<ComponentProps<typeof LoadHealthCellCheck>, "label">;
};

export function LoadHealthCellRow({ cell, check }: LoadHealthCellRowProps) {
  return (
    <TableRow>
      <TableCell className="ps-card-inline font-medium">{cell.name}</TableCell>
      <TableCell numeric>{cell.days}</TableCell>
      <TableCell numeric>{cell.missing}</TableCell>
      <TableCell numeric>{cell.outage}</TableCell>
      <TableCell numeric>{cell.slashZero}</TableCell>
      <TableCell numeric>{cell.nil}</TableCell>
      <TableCell numeric className="pe-card-inline">
        <LoadHealthCellCheck {...check} label={cell.include} />
      </TableCell>
    </TableRow>
  );
}
// One cell's row in E4's Cells table (E4 §4): its name, days reported, missing and outage days, "/0", NIL and its checkbox.
