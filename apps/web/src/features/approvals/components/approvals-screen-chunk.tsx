"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { ApprovalsScreenProps } from "./approvals-screen";
import { ApprovalsSkeleton } from "./approvals-skeleton";

const screen = createChunk<ApprovalsScreenProps>(async () => {
  const { ApprovalsScreen: loaded } = await import("./approvals-screen");
  return loaded;
});

export function ApprovalsScreen(props: ApprovalsScreenProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(screen);
  if (error) {
    const title = words.states.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) return <ApprovalsSkeleton words={words} />;
  return createElement(view, props);
}
// E7's screen in its own chunk (P147): its skeleton in the same shape meanwhile, and its own error with Retry if the code fails to come.
