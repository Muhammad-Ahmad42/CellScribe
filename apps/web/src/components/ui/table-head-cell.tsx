import type { ThHTMLAttributes } from "react";

import { Icon } from "@/components/ui/icon";
import { arrowDownGlyph } from "@/components/ui/icons";
import { tv } from "@/lib/styling/variants";

const headCellStyles = tv({
  base: "top-0 z-(--z-sticky) border-b border-border bg-table-head px-3 py-table-head text-start text-label whitespace-nowrap text-text-muted group-data-[density=compact]/table:py-table-head-compact group-data-[sticky]/table:sticky",
  variants: { numeric: { true: "text-end" } },
});

const sortStyles = tv({
  base: "inline-flex items-center gap-1 focus-visible:focus-ring",
  variants: { sorted: { true: "text-text" } },
});

export type SortDirection = "ascending" | "descending";

type TableHeadCellProps = ThHTMLAttributes<HTMLTableCellElement> & {
  numeric?: boolean;
  sort?: SortDirection;
  onSort?: () => void;
};

export function TableHeadCell({
  numeric,
  sort,
  onSort,
  scope = "col",
  className,
  children,
  ...rest
}: TableHeadCellProps) {
  return (
    <th
      scope={scope}
      aria-sort={onSort ? sort : undefined}
      className={headCellStyles({ numeric, className })}
      {...rest}
    >
      {onSort ? (
        <button
          type="button"
          onClick={onSort}
          className={sortStyles({ sorted: Boolean(sort) })}
        >
          {children}
          {sort ? (
            <Icon
              glyph={arrowDownGlyph}
              size="sm"
              className={sort === "ascending" ? "rotate-180" : undefined}
            />
          ) : null}
        </button>
      ) : (
        children
      )}
    </th>
  );
}
// A column header of the Table (cs-table th, cs-sort): plain or sortable, the sorted one named by aria-sort and drawn with its arrow.
