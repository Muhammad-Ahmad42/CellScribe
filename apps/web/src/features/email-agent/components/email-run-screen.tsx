"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import { EmailRunFailure } from "./email-run-failure";
import type { EmailRunPageProps } from "./email-run-page";
import { EmailRunSkeleton } from "./email-run-skeleton";

const page = createChunk<EmailRunPageProps>(async () => {
  const { EmailRunPage } = await import("./email-run-page");
  return EmailRunPage;
});

export function EmailRunScreen(props: EmailRunPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId: null, page: words.states.page, access };
    return (
      <EmailRunFailure
        {...failure}
        title={words.states.email}
        error={error}
        onRetry={retry}
      />
    );
  }
  if (!view) return <EmailRunSkeleton label={words.states.loading} />;
  return createElement(view, props);
}
// F3 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
