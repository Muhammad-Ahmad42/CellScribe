"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { createChunk, useChunk } from "@/lib/chunks";

import type { WorklistScreenProps } from "./worklist-screen";
import { WorklistSkeleton } from "./worklist-skeleton";

const screen = createChunk<WorklistScreenProps>(async () => {
  const { WorklistScreen: loaded } = await import("./worklist-screen");
  return loaded;
});

export function Worklist(props: WorklistScreenProps) {
  const { words } = props;
  const { view, error, retry } = useChunk(screen);
  if (view) return createElement(view, props);
  return (
    <>
      <h1 className="sr-only">{words.own.title}</h1>
      {error ? (
        <PartError
          title={words.own.error}
          error={error}
          access={words.states}
          onRetry={retry}
        />
      ) : (
        <Card padding="none">
          <WorklistSkeleton />
        </Card>
      )}
    </>
  );
}
// D2's screen in its own chunk (P147): its skeleton meanwhile, the page's own error with Retry if the code fails.
