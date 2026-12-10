"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";
import { useCan } from "@/lib/session";

import type { WaitingForYouCardProps } from "./waiting-for-you-card";
import { WaitingForYouError } from "./waiting-for-you-error";
import { WaitingForYouSkeleton } from "./waiting-for-you-skeleton";

const card = createChunk<WaitingForYouCardProps>(async () => {
  const { WaitingForYouCard: loaded } = await import("./waiting-for-you-card");
  return loaded;
});

export function WaitingForYouCard(props: WaitingForYouCardProps) {
  const { workspaceId, words } = props;
  const allowed = useCan("approvals.read", { workspaceId });
  const { view, error, retry } = useChunk(card, allowed);
  if (!allowed) return null;
  if (error)
    return <WaitingForYouError {...{ words, error }} onRetry={retry} />;
  if (!view) return <WaitingForYouSkeleton label={words.home.loading} />;
  return createElement(view, props);
}
// D1's Waiting for you card in its own chunk (P147), for a person who may see it: its skeleton meanwhile, its own error if it fails.
