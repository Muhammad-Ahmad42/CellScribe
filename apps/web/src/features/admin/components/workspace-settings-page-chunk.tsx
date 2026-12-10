"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { WorkspaceSettingsPageProps } from "./workspace-settings-page";
import { WorkspaceSettingsSkeleton } from "./workspace-settings-skeleton";

const page = createChunk<WorkspaceSettingsPageProps>(async () => {
  const { WorkspaceSettingsPage: loaded } =
    await import("./workspace-settings-page");
  return loaded;
});

export function WorkspaceSettingsPage(props: WorkspaceSettingsPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const title = words.error;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) return <WorkspaceSettingsSkeleton words={words} />;
  return createElement(view, props);
}
// J6's page in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
