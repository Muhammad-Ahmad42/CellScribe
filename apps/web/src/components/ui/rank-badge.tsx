import type { HTMLAttributes } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type RankBadgeProps = HTMLAttributes<HTMLSpanElement> & { rank: number };

export function RankBadge({ rank, className, ...rest }: RankBadgeProps) {
  return (
    <span
      className={mergeClasses(
        "inline-grid size-rank-badge place-items-center rounded-rank-badge bg-surface-3 text-badge text-text-muted tabular-nums",
        className,
      )}
      {...rest}
    >
      {rank}
    </span>
  );
}
// The RankBadge (rk, E6; P14): an issue's rank in a small rounded square, for a rank column of w-rank-column.
