"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { ChangeDetailPageProps } from "./change-detail-page";
import { ChangeDetailSkeleton } from "./change-detail-skeleton";

const screen = createChunk<ChangeDetailPageProps>(async () => {
  const { ChangeDetailPage: loaded } = await import("./change-detail-page");
  return loaded;
});

export function ChangeVerification(props: ChangeDetailPageProps) {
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
  if (!view) return <ChangeDetailSkeleton label={words.loading} />;
  return createElement(view, props);
}
// D10's screen in its own chunk (P147): its skeleton meanwhile, and the page's own error with Retry if the code fails to come.
