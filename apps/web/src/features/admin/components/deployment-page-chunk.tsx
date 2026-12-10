"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { DeploymentPageProps } from "./deployment-page";
import { DeploymentSkeleton } from "./deployment-skeleton";

const page = createChunk<DeploymentPageProps>(async () => {
  const { DeploymentPage: loaded } = await import("./deployment-page");
  return loaded;
});

export function DeploymentPage(props: DeploymentPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const title = words.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) return <DeploymentSkeleton words={words} />;
  return createElement(view, props);
}
// J17's page in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
