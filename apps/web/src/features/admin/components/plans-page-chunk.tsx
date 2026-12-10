"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { PlansPageProps } from "./plans-page";
import { PlansSkeleton } from "./plans-skeleton";

const page = createChunk<PlansPageProps>(async () => {
  const { PlansPage: loaded } = await import("./plans-page");
  return loaded;
});

export function PlansPage(props: PlansPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const title = words.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) return <PlansSkeleton words={words} />;
  return createElement(view, props);
}
// J18's page in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
