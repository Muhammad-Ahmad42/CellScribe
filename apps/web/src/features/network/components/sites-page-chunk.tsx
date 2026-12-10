"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { createChunk, useChunk } from "@/lib/chunks";

import type { SitesPageProps } from "./sites-page";
import { SitesSkeleton } from "./sites-skeleton";

const page = createChunk<SitesPageProps>(async () => {
  const { SitesPage: loaded } = await import("./sites-page");
  return loaded;
});

export function SitesPage(props: SitesPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (view) return createElement(view, props);
  return (
    <>
      <PageHeader title={words.title} />
      {error ? (
        <PartError
          title={words.errorTitle}
          error={error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <SitesSkeleton label={words.loading} />
        </Card>
      )}
    </>
  );
}
// J9 in its chunk (P147): the title and five skeleton rows meanwhile, its own error with Retry if the code fails to load.
