import type { HTMLAttributes, ReactNode } from "react";

import { tv, type VariantProps } from "@/lib/styling/variants";

const figureSourceRow = tv({
  slots: {
    root: "flex flex-col gap-stack-tight border-t border-border py-figure-source-row first:border-t-0 first:pt-0",
    head: "flex flex-wrap items-baseline justify-between gap-2 text-secondary-bold",
    figure: "tabular-nums",
    sources: "flex flex-wrap items-center gap-2 pointer-coarse:gap-y-6",
  },
  variants: {
    weight: {
      row: {},
      figure: {
        head: "text-secondary",
        figure: "font-semibold",
        sources: "gap-mark-row",
      },
    },
  },
  defaultVariants: { weight: "row" },
});

type FigureSourceRowProps = HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof figureSourceRow> & {
    label: ReactNode;
    figure: ReactNode;
    sources: ReactNode;
  };

export function FigureSourceRow({
  label,
  figure,
  sources,
  weight,
  className,
  ...rest
}: FigureSourceRowProps) {
  const styles = figureSourceRow({ weight });
  return (
    <div className={styles.root({ className })} {...rest}>
      <div className={styles.head()}>
        <span>{label}</span>
        <span className={styles.figure()}>{figure}</span>
      </div>
      <div className={styles.sources()}>{sources}</div>
    </div>
  );
}
// The FigureSourceRow (frow): one figure with its label and sources; weight "figure" sets only the figure in bold, as F5 draws it.
