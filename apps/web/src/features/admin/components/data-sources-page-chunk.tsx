"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { DataSourcesPageProps } from "./data-sources-page";
import { DataSourcesSkeleton } from "./data-sources-skeleton";

const page = createChunk<DataSourcesPageProps>(async () => {
  const loaded = await import("./data-sources-page");
  return loaded.DataSourcesPage;
});

export function DataSourcesPage(props: DataSourcesPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const title = words.error;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (view) return createElement(view, props);
  return <DataSourcesSkeleton label={words.loading} />;
}
// J7 in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
