"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { createChunk, useChunk } from "@/lib/chunks";
import { useAccess } from "@/lib/session";

import type { NetworkHealthCardProps } from "./network-health-card";
import { NetworkHealthSkeleton } from "./network-health-skeleton";

const FRAME =
  "grow basis-split-side max-wide:basis-full wide:not-only:max-w-split-side-wide";

const card = createChunk<NetworkHealthCardProps>(async () => {
  const { NetworkHealthCard: loaded } = await import("./network-health-card");
  return loaded;
});

export function NetworkHealthCard(props: NetworkHealthCardProps) {
  const { words, access } = props;
  const allowed = useAccess({
    capability: "cells.read",
    flag: "web_workspace",
  });
  const { view, error, retry } = useChunk(card, allowed);
  if (!allowed) return null;
  if (error) {
    return (
      <PartError
        className={FRAME}
        title={words.error}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (!view) {
    return (
      <Card
        padding="compact"
        aria-busy="true"
        className={`flex flex-col gap-3 ${FRAME}`}
      >
        <Skeleton className="h-8 w-1/2" />
        <NetworkHealthSkeleton />
      </Card>
    );
  }
  return createElement(view, props);
}
// D1's Network health in its own chunk with the heatmap (P147), for who may see it: its skeleton meanwhile, an error with Retry.
