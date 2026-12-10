"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { createChunk, useChunk } from "@/lib/chunks";

import { RecipientListSkeleton } from "./recipient-list-skeleton";
import type { RecipientListsPageProps } from "./recipient-lists-page";

const page = createChunk<RecipientListsPageProps>(async () => {
  const { RecipientListsPage: loaded } = await import("./recipient-lists-page");
  return loaded;
});

export function RecipientListsPage(props: RecipientListsPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (view) return createElement(view, props);
  return (
    <div className="flex min-w-0 flex-col gap-page-region">
      <PageHeader title={words.title} description={words.line} />
      {error ? (
        <PartError
          title={words.errorTitle}
          error={error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <RecipientListSkeleton label={words.loading} />
      )}
    </div>
  );
}
// J11 in its chunk (P147): the header and the cards' skeleton meanwhile, its own error with Retry if the code fails to load.
