import type { HTMLAttributes } from "react";

import { mergeClasses } from "@/lib/styling/variants";

type LabelledDividerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  label: string;
};

export function LabelledDivider({
  label,
  className,
  ...rest
}: LabelledDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={mergeClasses("flex items-center gap-3", className)}
      {...rest}
    >
      <span className="h-hairline flex-1 bg-glass-line" />
      <span className="text-meta-inline text-text-muted">{label}</span>
      <span className="h-hairline flex-1 bg-glass-line" />
    </div>
  );
}
// The labelled divider (A1, P57): a glass-line hairline split by one short word, such as the sign-in "or".
