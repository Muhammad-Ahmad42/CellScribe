import type { TdHTMLAttributes } from "react";

import { tv } from "@/lib/styling/variants";

const cellStyles = tv({
  base: "h-table-row border-b border-border px-3 align-middle whitespace-nowrap group-last/row:border-b-0 group-data-[density=compact]/table:h-table-row-compact pointer-coarse:group-data-[density=compact]/table:has-[a,button]:h-control-touch",
  variants: {
    numeric: { true: "text-end tabular-nums" },
    header: { true: "text-start font-normal" },
  },
});

type TableCellProps = TdHTMLAttributes<HTMLTableCellElement> & {
  numeric?: boolean;
  header?: boolean;
};

export function TableCell({
  numeric,
  header,
  className,
  ...rest
}: TableCellProps) {
  const classes = cellStyles({ numeric, header, className });
  if (header) return <th scope="row" className={classes} {...rest} />;
  return <td className={classes} {...rest} />;
}
// A body cell of the Table (cs-table td): 48 high, 32 when compact, figures at the end in tabular numerals, or a row header.
