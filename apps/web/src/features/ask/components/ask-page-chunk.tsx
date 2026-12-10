"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { AskPageProps } from "./ask-page";
import { AskPageSkeleton } from "./ask-page-skeleton";

const page = createChunk<AskPageProps>(async () => {
  const { AskPage: loaded } = await import("./ask-page");
  return loaded;
});

export function AskPage(props: AskPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <>
        <h1 className="sr-only">{words.title}</h1>
        <PartError
          title={words.loadFailed}
          error={error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  if (!view) return <AskPageSkeleton />;
  return createElement(view, props);
}
// D11 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
