"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { ChangesPageProps } from "./changes-page";
import { ChangesPageSkeleton } from "./changes-page-skeleton";

const page = createChunk<ChangesPageProps>(async () => {
  const { ChangesPage: loaded } = await import("./changes-page");
  return loaded;
});

export function ChangesPage(props: ChangesPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    return (
      <>
        <h1 className="sr-only">{words.title}</h1>
        <PartError
          title={words.error}
          error={error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  if (!view) return <ChangesPageSkeleton />;
  return createElement(view, props);
}
// D9 in its chunk (P147): its skeleton meanwhile, its own error with Retry if the code fails to load.
