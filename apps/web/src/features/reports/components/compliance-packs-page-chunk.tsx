"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { CompliancePacksPageProps } from "./compliance-packs-page";
import { CompliancePacksSkeleton } from "./compliance-packs-skeleton";
import { ReportsFailure } from "./reports-failure";

const page = createChunk<CompliancePacksPageProps>(async () => {
  const { CompliancePacksPage: loaded } =
    await import("./compliance-packs-page");
  return loaded;
});

export function CompliancePacksPage(props: CompliancePacksPageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = {
      workspaceId,
      page: words.title,
      title: words.errors.list,
    };
    return (
      <ReportsFailure {...failure} {...{ error, access }} onRetry={retry} />
    );
  }
  if (!view) return <CompliancePacksSkeleton />;
  return createElement(view, props);
}
// G3 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
