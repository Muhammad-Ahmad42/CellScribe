"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { NetworkHealthPageProps } from "./network-health-page";
import { NetworkHealthSkeleton } from "./network-health-skeleton";

const page = createChunk<NetworkHealthPageProps>(async () => {
  const { NetworkHealthPage: loaded } = await import("./network-health-page");
  return loaded;
});

export function NetworkHealthPage(props: NetworkHealthPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <>
        <h1 className="sr-only">{words.title}</h1>
        <PartError
          title={words.states.error.heatmap}
          error={error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  if (!view) return <NetworkHealthSkeleton />;
  return createElement(view, props);
}
// D6 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
