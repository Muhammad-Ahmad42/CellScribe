"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import { EmailsFailure } from "./emails-failure";
import type { QuarantinePageProps } from "./quarantine-page";
import { QuarantinePageSkeleton } from "./quarantine-page-skeleton";

const page = createChunk<QuarantinePageProps>(async () => {
  const { QuarantinePage: loaded } = await import("./quarantine-page");
  return loaded;
});

export function QuarantinePage(props: QuarantinePageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <EmailsFailure {...failure} {...{ error, access }} onRetry={retry} />
    );
  }
  if (!view) return <QuarantinePageSkeleton />;
  return createElement(view, props);
}
// F7 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
