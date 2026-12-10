"use client";

import { createElement } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { WorkspaceAccessPageProps } from "./workspace-access-page";
import { WorkspaceAccessSkeleton } from "./workspace-access-skeleton";

const screen = createChunk<WorkspaceAccessPageProps>(async () => {
  const { WorkspaceAccessPage: loaded } =
    await import("./workspace-access-page");
  return loaded;
});

export function WorkspaceAccessChunk(props: WorkspaceAccessPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(screen);
  if (error) {
    const title = words.page.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) {
    return (
      <>
        <PageHeader title={words.page.title} />
        <WorkspaceAccessSkeleton label={words.page.loading} />
      </>
    );
  }
  return createElement(view, props);
}
// I2 in its own chunk (P147): the title and skeleton rows meanwhile, and its own error with Retry if the code fails to come.
