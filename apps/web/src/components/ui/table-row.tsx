import type { HTMLAttributes } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type TableRowProps = HTMLAttributes<HTMLTableRowElement> & {
  selected?: boolean;
};

export function TableRow({ selected, className, ...rest }: TableRowProps) {
  return (
    <tr
      aria-selected={selected}
      className={mergeClasses(
        "group/row hover:bg-table-row-hover aria-selected:bg-primary-soft",
        className,
      )}
      {...rest}
    />
  );
}
// A body row of the Table (cs-table tbody tr): the hover fill, and the primary tint when aria-selected.
