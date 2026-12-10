"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { ChangeProposalPageProps } from "./change-proposal-page";
import { ChangeProposalSkeleton } from "./change-proposal-skeleton";

const screen = createChunk<ChangeProposalPageProps>(async () => {
  const { ChangeProposalPage: loaded } = await import("./change-proposal-page");
  return loaded;
});

export function ChangeProposalScreen(props: ChangeProposalPageProps) {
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
  if (!view) return <ChangeProposalSkeleton label={words.loading} />;
  return createElement(view, props);
}
// D14's screen in its own chunk (P147): its skeleton meanwhile, and the page's own error with Retry if the code fails to come.
