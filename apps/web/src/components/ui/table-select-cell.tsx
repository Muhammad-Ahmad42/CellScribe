import type { ComponentProps } from "react";

import { SelectBox } from "@/components/ui/select-box";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { mergeClasses } from "@/lib/styling/variants";

type TableSelectCellProps = ComponentProps<typeof SelectBox> & {
  header?: boolean;
  cellClassName?: string;
};

export function TableSelectCell({
  header,
  cellClassName,
  ...box
}: TableSelectCellProps) {
  const Cell = header ? TableHeadCell : TableCell;
  return (
    <Cell className={mergeClasses("w-table-select pe-0", cellClassName)}>
      <SelectBox {...box} />
    </Cell>
  );
}
// The selection column of the Table (cs-table .sel): the shared row checkbox in a narrow cell.
