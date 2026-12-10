import type { HTMLAttributes } from "react";

import { MeterFill } from "@/components/data-viz/meter-fill";
import { mergeClasses } from "@/lib/styling/variants";

type ProgressProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  value: number;
  label: string;
};

export function Progress({ value, label, className, ...rest }: ProgressProps) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      {...rest}
      className={mergeClasses(
        "h-meter overflow-hidden rounded-full bg-surface-3",
        className,
      )}
    >
      <MeterFill value={value} />
    </div>
  );
}
// The Progress (cs-progress): a 6-high meter with a role and its value.
