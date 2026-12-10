"use client";

import { type ReactNode, useId } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Sparkline } from "@/components/data-viz/sparkline";
import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { StatCard } from "@/components/ui/stat-card";
import { appError } from "@/lib/errors";

import type { ManagerOverviewWords } from "../lib/manager-overview-words";

type PartState = { status: "ok" | "unavailable"; trace_id: string | null };

export type HealthCardProps = {
  part: PartState;
  label: string;
  figure: ReactNode;
  line: ReactNode;
  trend: readonly (number | null)[];
  enough: boolean;
  pill?: ReactNode;
  edge?: "critical" | "warning";
  words: ManagerOverviewWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function ManagerOverviewHealthCard(props: HealthCardProps) {
  const { part, label, words, access, onRetry } = props;
  const labelId = useId();
  if (part.status === "unavailable") {
    const error = appError("unavailable", {
      traceId: part.trace_id,
      cause: "timeout",
    });
    return (
      <PartError
        title={words.health.error}
        error={error}
        access={access}
        onRetry={onRetry}
      />
    );
  }
  return (
    <StatCard
      as="article"
      labelId={labelId}
      edge={props.edge}
      label={
        <>
          {label}
          {props.pill}
        </>
      }
      figure={props.figure}
    >
      <span className="text-meta text-text-muted">{props.line}</span>
      {props.enough ? (
        <span aria-hidden="true">
          <Sparkline values={props.trend} size="kpi" reveal />
        </span>
      ) : (
        <Pill tone="outline" icon={statusUnknownGlyph}>
          {words.health.notEnough}
        </Pill>
      )}
    </StatCard>
  );
}
// One of H1's five health cards (H1 §4): its label and pill, the figure, its line and the 14-day sparkline, or its own error.
