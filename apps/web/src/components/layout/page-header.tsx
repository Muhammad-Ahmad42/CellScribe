import type { HTMLAttributes, ReactNode } from "react";

import { mergeClasses, tv, type VariantProps } from "@/lib/styling/variants";

const pageHeader = tv({
  slots: {
    row: "flex flex-wrap items-end justify-between gap-4 ground-text",
    heading: "flex flex-col gap-stack-text",
    title: "text-page-title",
    marksRow: "flex flex-wrap items-center gap-2",
    meta: "text-body text-text-muted",
    actionsRow: "flex flex-wrap items-center gap-2",
  },
  variants: {
    withMarks: { true: { heading: "gap-stack-tight" } },
    marksGap: { even: {}, wide: { marksRow: "gap-x-3" } },
    metaFigures: { tabular: { meta: "tabular-nums" }, proportional: {} },
    titleSize: {
      page: {},
      greeting: { title: "text-greeting" },
    },
  },
  defaultVariants: { marksGap: "even", metaFigures: "tabular", titleSize: "page" },
});

type PageHeaderProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> &
  Omit<VariantProps<typeof pageHeader>, "withMarks"> & {
    title: ReactNode;
    description?: ReactNode;
    marks?: ReactNode;
    crumbs?: ReactNode;
    actions?: ReactNode;
  };

export function PageHeader({
  title,
  description,
  marks,
  crumbs,
  actions,
  marksGap,
  metaFigures,
  titleSize,
  className,
  ...rest
}: PageHeaderProps) {
  const styles = pageHeader({
    withMarks: Boolean(marks),
    marksGap,
    metaFigures,
    titleSize,
  });
  const meta = description ? (
    <p className={styles.meta()}>{description}</p>
  ) : null;
  const head = (
    <div
      className={crumbs ? styles.row() : styles.row({ className })}
      {...(crumbs ? {} : rest)}
    >
      <div className={styles.heading()}>
        <h1 className={styles.title()}>{title}</h1>
        {marks ? (
          <div className={styles.marksRow()}>
            {marks}
            {meta}
          </div>
        ) : (
          meta
        )}
      </div>
      {actions ? <div className={styles.actionsRow()}>{actions}</div> : null}
    </div>
  );
  if (!crumbs) return head;
  return (
    <div
      className={mergeClasses("flex flex-col gap-2 ground-text", className)}
      {...rest}
    >
      {crumbs}
      {head}
    </div>
  );
}
// The page header of the screens: optional crumbs, the title with its meta line (tabular unless proportional) or marks, and actions.
