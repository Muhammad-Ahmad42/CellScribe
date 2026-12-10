"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { OverviewPageProps } from "./overview-page";
import { OverviewSkeleton } from "./overview-skeleton";

const page = createChunk<OverviewPageProps>(async () => {
  const { OverviewPage: loaded } = await import("./overview-page");
  return loaded;
});

export function OverviewPage(props: OverviewPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <>
        <h1 className="sr-only">{words.title}</h1>
        <PartError
          title={words.error}
          error={error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  if (!view) return <OverviewSkeleton />;
  return createElement(view, props);
}
// F1 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
