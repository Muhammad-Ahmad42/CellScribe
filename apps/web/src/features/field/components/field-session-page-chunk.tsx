"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { FieldSessionPageProps } from "./field-session-page";
import { SessionFailure } from "./session-failure";
import { SessionPageSkeleton } from "./session-page-skeleton";

const page = createChunk<FieldSessionPageProps>(async () => {
  const { FieldSessionPage: loaded } = await import("./field-session-page");
  return loaded;
});

export function FieldSessionPage(props: FieldSessionPageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <SessionFailure
        {...{ workspaceId, access }}
        page={words.page}
        title={words.error}
        error={error}
        onRetry={retry}
      />
    );
  }
  if (!view) return <SessionPageSkeleton label={words.loading} />;
  return createElement(view, props);
}
// K14 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
