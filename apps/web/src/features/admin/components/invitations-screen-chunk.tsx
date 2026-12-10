"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { InvitationsScreenProps } from "./invitations-screen";
import { InvitationsPageSkeleton } from "./invitations-page-skeleton";

const screen = createChunk<InvitationsScreenProps>(async () => {
  const { InvitationsScreen: loaded } = await import("./invitations-screen");
  return loaded;
});

export function InvitationsScreen(props: InvitationsScreenProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(screen);
  if (error) {
    const title = words.page.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) return <InvitationsPageSkeleton words={words.page} />;
  return createElement(view, props);
}
// B6's screen in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
