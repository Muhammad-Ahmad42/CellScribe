"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { SsoPageProps } from "./sso-page";
import { SsoSkeleton } from "./sso-skeleton";

const page = createChunk<SsoPageProps>(async () => {
  const { SsoPage: loaded } = await import("./sso-page");
  return loaded;
});

export function SsoPage(props: SsoPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const title = words.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) return <SsoSkeleton words={words} />;
  return createElement(view, props);
}
// J5's page in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
