import type { ReactNode } from "react";

import { Card } from "./card";

type StatCardEdge = "primary" | "critical" | "warning" | "neutral" | "info";

type StatCardProps = {
  label: ReactNode;
  figure: ReactNode;
  tint?: boolean;
  edge?: StatCardEdge;
  as?: "li" | "article";
  labelId?: string;
  className?: string;
  children?: ReactNode;
};

export function StatCard({
  label,
  figure,
  tint = false,
  edge,
  as: Element = "li",
  labelId,
  className,
  children,
}: StatCardProps) {
  return (
    <Card
      asChild
      padding="screen"
      tone={tint ? "tint" : "default"}
      edge={edge ?? (tint ? "primary" : "none")}
      className={className}
    >
      <Element
        aria-labelledby={labelId}
        className="flex flex-col gap-stack-tight"
      >
        <span id={labelId} className="flex items-center gap-1 text-control">
          {label}
        </span>
        <span className="text-figure-lg tabular-nums">{figure}</span>
        {children}
      </Element>
    </Card>
  );
}
// A stat card (P243), as on D1's KPI cards: the label, the large figure and its lines, with an edge for attention or one status.
