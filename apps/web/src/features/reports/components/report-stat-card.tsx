import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

type ReportStatCardProps = {
  label: string;
  figure: ReactNode;
  tint?: boolean;
  children: ReactNode;
};

export function ReportStatCard({
  label,
  figure,
  tint,
  children,
}: ReportStatCardProps) {
  return (
    <Card asChild padding="compact" tone={tint ? "tint" : "default"}>
      <li className="flex flex-col gap-stack-tight">
        <span className="text-label tracking-label text-text-muted">
          {label}
        </span>
        <span className="text-figure-lg tabular-nums">{figure}</span>
        {children}
      </li>
    </Card>
  );
}
// One of G2's stat cards (G2 §4.1): its label in Mist, the large figure, and one 13/20 line below.
