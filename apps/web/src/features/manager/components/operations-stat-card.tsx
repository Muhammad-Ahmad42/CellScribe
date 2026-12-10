"use client";

import { useId } from "react";

import { Sparkline } from "@/components/data-viz/sparkline";
import { StatCard } from "@/components/ui/stat-card";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

type OperationsStatCardProps = {
  label: string;
  figure: string;
  hidden?: string;
  line: string;
  trend?: readonly (number | null)[];
  edge?: "warning";
};

export function OperationsStatCard(props: OperationsStatCardProps) {
  const { label, figure, hidden, line, trend, edge } = props;
  const labelId = useId();
  return (
    <StatCard
      as="article"
      labelId={labelId}
      label={label}
      edge={edge}
      figure={
        <>
          {figure}
          {hidden ? <VisuallyHidden>{hidden}</VisuallyHidden> : null}
        </>
      }
    >
      <span className="text-meta text-text-muted">{line}</span>
      {trend ? (
        <span aria-hidden="true">
          <Sparkline values={trend} size="kpi" reveal />
        </span>
      ) : null}
    </StatCard>
  );
}
// One of H3's four stat cards (H3 §4): the label, the large figure, its line and, for data health, a sparkline.
