"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { EmailsPageProps } from "./emails-page";
import { EmailsFailure } from "./emails-failure";
import { EmailsPageSkeleton } from "./emails-page-skeleton";

const page = createChunk<EmailsPageProps>(async () => {
  const { EmailsPage: loaded } = await import("./emails-page");
  return loaded;
});

export function EmailsPage(props: EmailsPageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <EmailsFailure {...failure} {...{ error, access }} onRetry={retry} />
    );
  }
  if (!view) return <EmailsPageSkeleton />;
  return createElement(view, props);
}
// F2 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
