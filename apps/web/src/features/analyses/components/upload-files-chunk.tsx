"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { createChunk, useChunk } from "@/lib/chunks";

import type { UploadFilesPageProps } from "./upload-files-page";

const page = createChunk<UploadFilesPageProps>(async () => {
  const { UploadFilesPage } = await import("./upload-files-page");
  return UploadFilesPage;
});

export function UploadFilesChunk(props: UploadFilesPageProps) {
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <PartError
        title={props.words.title}
        error={error}
        access={props.access}
        onRetry={retry}
      />
    );
  }
  if (!view) {
    return (
      <Card aria-busy="true" padding="screen" className="flex flex-col gap-3">
        <Skeleton className="h-skeleton-block w-full" />
        <Skeleton className="h-control w-1/3 self-end rounded-control-sm" />
      </Card>
    );
  }
  return createElement(view, props);
}
// E3 in its own chunk (P147): a card's skeleton meanwhile, and its error with Retry if the code fails to arrive.
