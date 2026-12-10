"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { WorkspacesPageProps } from "./workspaces-page";
import { WorkspacesPageSkeleton } from "./workspaces-page-skeleton";

const page = createChunk<WorkspacesPageProps>(async () => {
  const { WorkspacesPage: loaded } = await import("./workspaces-page");
  return loaded;
});

export function WorkspacesPageChunk(props: WorkspacesPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <>
        <h1 className="sr-only">{words.title}</h1>
        <PartError title={words.error} {...{ error, access }} onRetry={retry} />
      </>
    );
  }
  if (!view) return <WorkspacesPageSkeleton />;
  return createElement(view, props);
}
// I1 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
