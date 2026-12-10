"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";
import { createChunk, useChunk } from "@/lib/chunks";
import { useCan } from "@/lib/session";

import { LoadCardSkeleton } from "./load-card-skeleton";
import type { TodaysLoadCardProps } from "./todays-load-card";

const card = createChunk<TodaysLoadCardProps>(async () => {
  const { TodaysLoadCard: loaded } = await import("./todays-load-card");
  return loaded;
});

export function TodaysLoadCard(props: TodaysLoadCardProps) {
  const { words, access } = props;
  const allowed = useCan("loads.read");
  const { view, error, retry } = useChunk(card, allowed);
  if (!allowed) return null;
  if (error) {
    return (
      <PartError
        className="min-h-summary-card-min"
        title={words.error}
        error={error}
        access={access}
        onRetry={retry}
      />
    );
  }
  if (!view) {
    return <LoadCardSkeleton title={<Skeleton className="h-3 w-12" />} />;
  }
  return createElement(view, props);
}
// D1's load card in its own chunk (P147), for who may see it: its skeleton meanwhile, its own error with Retry if the code fails.
