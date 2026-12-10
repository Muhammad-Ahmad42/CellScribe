"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { createChunk, useChunk } from "@/lib/chunks";

import type { ActionLibraryPageProps } from "./action-library-page";
import { ActionLibrarySkeleton } from "./action-library-skeleton";

const page = createChunk<ActionLibraryPageProps>(async () => {
  const { ActionLibraryPage: loaded } = await import("./action-library-page");
  return loaded;
});

export function ActionLibraryPage(props: ActionLibraryPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (view) return createElement(view, props);
  return (
    <>
      <PageHeader title={words.title} description={words.line} />
      {error ? (
        <PartError
          title={words.errorTitle}
          error={error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <ActionLibrarySkeleton label={words.loading} />
      )}
    </>
  );
}
// J13 in its chunk (P147): the header and the skeleton meanwhile, its own error with Retry if the code fails to load.
