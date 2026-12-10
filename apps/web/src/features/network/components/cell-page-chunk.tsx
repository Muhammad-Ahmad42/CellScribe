"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { CellPageProps } from "./cell-page";
import { CellPageSkeleton } from "./cell-page-skeleton";

const screen = createChunk<CellPageProps>(async () => {
  const { CellPage: loaded } = await import("./cell-page");
  return loaded;
});

export function CellPage(props: CellPageProps) {
  const { page, words, access } = props;
  const { view, error, retry } = useChunk(screen);
  if (error) {
    return (
      <>
        <h1 className="sr-only">{page}</h1>
        <PartError
          title={words.error}
          error={error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  if (!view) return <CellPageSkeleton />;
  return createElement(view, props);
}
// D5's screen in its own chunk (P147): its skeleton meanwhile, and the page's own error with Retry if the code fails to come.
