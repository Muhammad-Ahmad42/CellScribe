"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { StartAnalysisPageProps } from "./start-analysis-page";
import { StartAnalysisSkeleton } from "./start-analysis-skeleton";

const page = createChunk<StartAnalysisPageProps>(async () => {
  const { StartAnalysisPage } = await import("./start-analysis-page");
  return StartAnalysisPage;
});

export function StartAnalysisChunk(props: StartAnalysisPageProps) {
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <PartError
        title={props.words.error}
        error={error}
        access={props.access}
        onRetry={retry}
      />
    );
  }
  if (!view) return <StartAnalysisSkeleton />;
  return createElement(view, props);
}
// E2 in its own chunk (P147): its skeleton meanwhile, and "Couldn't load the form" with Retry if the code fails to arrive.
