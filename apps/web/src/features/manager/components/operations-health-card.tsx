"use client";

import { useId } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";

import type { OperationsView } from "../hooks/use-operations-address";
import {
  scoreTrendData,
  scoreTrendLabel,
  scoreTrendTable,
} from "../lib/operations-trend";
import type { OperationsWords } from "../lib/operations-words";
import type { Operations } from "../schemas/operations-schema";
import { OperationsHealthChart } from "./operations-health-chart";
import { OperationsHealthHead } from "./operations-health-head";
import { OperationsHealthTable } from "./operations-health-table";
import { OperationsPart } from "./operations-part";

type HealthCardProps = {
  view: Operations;
  mode: OperationsView;
  onMode: (mode: OperationsView) => void;
  words: OperationsWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function OperationsHealthCard(props: HealthCardProps) {
  const { view, mode, onMode, words, access, onRetry } = props;
  const titleId = useId();
  const days = view.data_health.value ?? [];
  return (
    <OperationsPart
      part={view.data_health}
      title={words.health.error}
      {...{ access, onRetry }}
    >
      <Card asChild padding="screen" className="flex flex-col gap-3">
        <section aria-labelledby={titleId}>
          <OperationsHealthHead {...{ titleId, view, mode, onMode, words }} />
          {mode === "table" ? (
            <OperationsHealthTable days={days} words={words} />
          ) : (
            <OperationsHealthChart
              title={words.health.error}
              access={access}
              chart={{
                label: scoreTrendLabel(days, words),
                data: scoreTrendData(days),
                legend: { line: words.health.legend },
                table: scoreTrendTable(days, words),
              }}
            />
          )}
        </section>
      </Card>
    </OperationsPart>
  );
}
// H3's Data health card (H3 §4): the head, then the 0 to 100 chart or the table of the same scores.
