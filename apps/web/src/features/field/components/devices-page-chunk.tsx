"use client";

import { createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type { DevicesPageProps } from "./devices-page";
import { DevicesFailure } from "./devices-failure";
import { DevicesPageSkeleton } from "./devices-page-skeleton";

const page = createChunk<DevicesPageProps>(async () => {
  const { DevicesPage: loaded } = await import("./devices-page");
  return loaded;
});

export function DevicesPage(props: DevicesPageProps) {
  const { workspaceId, words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <DevicesFailure {...failure} {...{ error, access }} onRetry={retry} />
    );
  }
  if (!view) return <DevicesPageSkeleton />;
  return createElement(view, props);
}
// J16 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
