"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";
import { createChunk, useChunk } from "@/lib/chunks";
import { useCan } from "@/lib/session";

import type { ReportHeaderActionsProps } from "./report-header-actions";

const BLOCK = "h-control w-12 max-tablet:w-full";

const actions = createChunk<ReportHeaderActionsProps>(async () => {
  const { ReportHeaderActions: loaded } = await import("./run-report-parts");
  return loaded;
});

export function ReportHeaderActions(props: ReportHeaderActionsProps) {
  const { words, access } = props;
  const allowed = useCan("reports.read");
  const { view, error, retry } = useChunk(actions, allowed);
  if (!allowed) return null;
  if (error) {
    return (
      <PartError
        title={words.card.error}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (!view) {
    return (
      <>
        <Skeleton className={BLOCK} />
        <Skeleton className={BLOCK} />
      </>
    );
  }
  return createElement(view, props);
}
// E6's report buttons in E6's report chunk (P147), for who may use them: two blocks meanwhile, an error with Retry.
