"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { LicencePageProps } from "./licence-page";
import { LicenceSkeleton } from "./licence-skeleton";

const page = createChunk<LicencePageProps>(async () => {
  const { LicencePage: loaded } = await import("./licence-page");
  return loaded;
});

export function LicencePage(props: LicencePageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const title = words.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) return <LicenceSkeleton words={words} />;
  return createElement(view, props);
}
// J19's page in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
