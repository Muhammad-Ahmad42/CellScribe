"use client";

import { createElement } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import type { RejectWords } from "@/lib/approvals";
import { createChunk, useChunk } from "@/lib/chunks";

import { useReply } from "../hooks/use-reply";
import type { ReplyWords } from "../lib/reply-words";
import { ReplyFailure } from "./reply-failure";
import { ReplySkeleton } from "./reply-skeleton";
import { ReplyUnavailable } from "./reply-unavailable";
import type { ReplyViewProps } from "./reply-view";

export type ReplyReviewScreenProps = {
  replyId: string;
  words: ReplyWords;
  access: AccessWords;
  reject: RejectWords;
};

const page = createChunk<ReplyViewProps>(async () => {
  const { ReplyView } = await import("./reply-view");
  return ReplyView;
});

export function ReplyReviewScreen(props: ReplyReviewScreenProps) {
  const { replyId, words, access, reject } = props;
  const { resource, store, workspaceId, retry } = useReply(replyId);
  const { data, error } = resource;
  const chunk = useChunk(page);
  if (error?.kind === "permission" || error?.kind === "not_found") {
    const name = words.crumbs.emailAgent;
    return <ReplyUnavailable {...{ access, workspaceId, error }} page={name} />;
  }
  if (chunk.error) {
    const failed = { words, access, error: chunk.error };
    return <ReplyFailure {...failed} onRetry={chunk.retry} />;
  }
  if (data && workspaceId && chunk.view) {
    const shown = { reply: data, store, workspaceId, words, reject };
    return createElement(chunk.view, { key: replyId, ...shown });
  }
  if (resource.status === "error") {
    return <ReplyFailure {...{ words, access, error }} onRetry={retry} />;
  }
  return <ReplySkeleton label={words.states.loading} />;
}
// F5 Reply review (F5 §8): the reply once it and its page's code are there, skeletons meanwhile, the error with Retry, or A8 or A9.
