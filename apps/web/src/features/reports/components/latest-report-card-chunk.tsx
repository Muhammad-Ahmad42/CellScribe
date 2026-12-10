"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";
import { useCan } from "@/lib/session";

import type { LatestReportCardProps } from "./latest-report-card";
import { LatestReportSkeleton } from "./latest-report-skeleton";

const card = createChunk<LatestReportCardProps>(async () => {
  const { LatestReportCard: loaded } = await import("./latest-report-card");
  return loaded;
});

export function LatestReportCard(props: LatestReportCardProps) {
  const { words, access } = props;
  const allowed = useCan("reports.read");
  const { view, error, retry } = useChunk(card, allowed);
  if (!allowed) return null;
  if (error) {
    return (
      <PartError
        className="min-h-summary-card-min"
        title={words.latest.error}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  }
  return view ? createElement(view, props) : <LatestReportSkeleton />;
}
// D1's report card in its own chunk (P147), for who may see it: its skeleton meanwhile, its own error with Retry if the code fails.
