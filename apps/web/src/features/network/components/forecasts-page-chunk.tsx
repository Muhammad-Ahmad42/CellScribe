"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { ForecastsPageProps } from "./forecasts-page";
import { ForecastsPageSkeleton } from "./forecasts-page-skeleton";

const page = createChunk<ForecastsPageProps>(async () => {
  const { ForecastsPage: loaded } = await import("./forecasts-page");
  return loaded;
});

export function ForecastsPage(props: ForecastsPageProps) {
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
  if (!view) return <ForecastsPageSkeleton />;
  return createElement(view, props);
}
// D8 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
