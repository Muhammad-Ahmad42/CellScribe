"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { createChunk, useChunk } from "@/lib/chunks";

import type { TeamWorkloadPageProps } from "./team-workload-page";
import { TeamWorkloadSkeleton } from "./team-workload-skeleton";

const page = createChunk<TeamWorkloadPageProps>(async () => {
  const { TeamWorkloadPage: loaded } = await import("./team-workload-page");
  return loaded;
});

export function TeamWorkloadPage(props: TeamWorkloadPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <>
        <PageHeader title={words.title} />
        <PartError
          title={words.loadFailed}
          error={error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  if (view) return createElement(view, props);
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <PageHeader title={words.title} />
      <TeamWorkloadSkeleton />
    </div>
  );
}
// H2 in its own chunk (P147): its title and skeleton meanwhile, its own error with Retry if the code fails to load.
