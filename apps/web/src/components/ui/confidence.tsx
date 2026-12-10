import type { HTMLAttributes, ReactNode } from "react";

import { MeterFill } from "@/components/data-viz/meter-fill";
import { mergeClasses } from "@/lib/styling/variants";

type ConfidenceProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  value: number;
  wide?: boolean;
  children: ReactNode;
};

export function Confidence({
  value,
  wide,
  className,
  children,
  ...rest
}: ConfidenceProps) {
  return (
    <span
      className={mergeClasses(
        "inline-flex items-center gap-2 text-secondary whitespace-nowrap",
        className,
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={`h-meter shrink-0 overflow-hidden rounded-full bg-surface-3 ${wide ? "w-conf-bar-lg" : "w-conf-bar"}`}
      >
        <MeterFill value={value} />
      </span>
      {children}
    </span>
  );
}
// Confidence (cs-conf): a small meter, then its word and percentage; the words carry the meaning, the meter is decorative.
