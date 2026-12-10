"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { EnergyPageProps } from "./energy-page";
import { EnergySkeleton } from "./energy-skeleton";

const page = createChunk<EnergyPageProps>(async () => {
  const { EnergyPage: loaded } = await import("./energy-page");
  return loaded;
});

export function EnergySavingsPage(props: EnergyPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <>
        <h1 className="sr-only">{words.title}</h1>
        <PartError
          title={words.error}
          error={error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  if (!view) return <EnergySkeleton label={words.loading} heading />;
  return createElement(view, props);
}
// D13 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
