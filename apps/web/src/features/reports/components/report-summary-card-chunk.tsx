"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { createChunk, useChunk } from "@/lib/chunks";
import { useCan } from "@/lib/session";

import type { ReportSummaryCardProps } from "./report-summary-card";

const FRAME = "grow basis-split-side wide:not-only:max-w-split-side-wide";

const card = createChunk<ReportSummaryCardProps>(async () => {
  const { ReportSummaryCard: loaded } = await import("./run-report-parts");
  return loaded;
});

export function ReportSummaryCard(props: ReportSummaryCardProps) {
  const { words, access } = props;
  const allowed = useCan("reports.read");
  const { view, error, retry } = useChunk(card, allowed);
  if (!allowed) return null;
  if (error) {
    return (
      <PartError
        className={FRAME}
        title={words.card.error}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (!view) {
    return (
      <Card
        padding="side"
        aria-busy="true"
        className="flex grow basis-split-side flex-col gap-card-loose wide:not-only:max-w-split-side-wide"
      >
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="size-icon-tile" />
        <Skeleton className="mt-auto h-8 w-1/2" />
      </Card>
    );
  }
  return createElement(view, props);
}
// E6's report card in its own chunk (P147), for a person who may see it: its skeleton meanwhile, its own error with Retry if it fails.
