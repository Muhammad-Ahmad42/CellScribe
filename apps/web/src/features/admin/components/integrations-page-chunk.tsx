"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { createChunk, useChunk } from "@/lib/chunks";

import type { IntegrationsPageProps } from "./integrations-page";
import { ConnectionRowsSkeleton } from "./integrations-skeleton";

const page = createChunk<IntegrationsPageProps>(async () => {
  const { IntegrationsPage: loaded } = await import("./integrations-page");
  return loaded;
});

export function IntegrationsPage(props: IntegrationsPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (view) return createElement(view, props);
  return (
    <>
      <PageHeader title={words.title} />
      {error ? (
        <PartError
          title={words.cards.loadFailed}
          error={error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <ConnectionRowsSkeleton label={words.loading} />
      )}
    </>
  );
}
// J15 in its chunk (P147): the header and the skeleton meanwhile, its own error with Retry if the code fails to load.
