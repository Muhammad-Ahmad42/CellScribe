"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { FileFormatsPageProps } from "./file-formats-page";
import { FileFormatsSkeleton } from "./file-formats-skeleton";

const page = createChunk<FileFormatsPageProps>(async () => {
  const { FileFormatsPage: loaded } = await import("./file-formats-page");
  return loaded;
});

export function FileFormatsPage(props: FileFormatsPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const title = words.mapping.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) return <FileFormatsSkeleton words={words} />;
  return createElement(view, props);
}
// J8's page in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
