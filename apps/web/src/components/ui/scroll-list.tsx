import type { ReactNode } from "react";

import { TableScroller } from "./table-scroller";

type ScrollListProps = { label: string; children: ReactNode };

export function ScrollList({ label, children }: ScrollListProps) {
  return (
    <TableScroller
      label={label}
      className="-m-1 scroll-py-2 p-1 focus-visible:focus-ring tablet:max-h-list-view tablet:overflow-y-auto"
    >
      {children}
    </TableScroller>
  );
}
// A long list of cards that scrolls inside its own height from the tablet width up, so the page stays short.
