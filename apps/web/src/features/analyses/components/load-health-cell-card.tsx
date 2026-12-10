import type { ComponentProps } from "react";

import type { CellView } from "../lib/load-health-cell-view";
import { LoadHealthCellCheck } from "./load-health-cell-check";

type LoadHealthCellCardProps = {
  cell: CellView;
  check: Omit<ComponentProps<typeof LoadHealthCellCheck>, "label">;
};

export function LoadHealthCellCard({ cell, check }: LoadHealthCellCardProps) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 font-medium wrap-anywhere">{cell.name}</span>
        <LoadHealthCellCheck {...check} label={cell.include} />
      </div>
      <span className="text-meta text-text-muted tabular-nums">
        {cell.line}
      </span>
    </div>
  );
}
// A cell as a card on a phone (E4 §10): its name with the checkbox at the end, then the days and values in one line.
