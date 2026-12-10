import { TableHeadCell } from "@/components/ui/table-head-cell";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { ReportSheetColumn } from "../schemas/report-sheet-schema";

type HeadProps = { column: ReportSheetColumn; first: boolean; rank: string };

export function ReportSheetHead({ column, first, rank }: HeadProps) {
  return (
    <TableHeadCell
      numeric={column.align === "end"}
      className={first ? "ps-card-inline" : undefined}
    >
      {column.type === "rank" ? (
        <>
          <span aria-hidden="true">{column.label}</span>
          <VisuallyHidden>{rank}</VisuallyHidden>
        </>
      ) : (
        column.label
      )}
    </TableHeadCell>
  );
}

// A sheet's column header (G2 §12): its label, "#" read as "Rank", figures at the end, the first padded.
