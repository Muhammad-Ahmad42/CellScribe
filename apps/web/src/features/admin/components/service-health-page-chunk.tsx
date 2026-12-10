"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { createChunk, useChunk } from "@/lib/chunks";

import { ServiceHealthCardsSkeleton } from "./service-health-cards-skeleton";
import type { ServiceHealthPageProps } from "./service-health-page";

const page = createChunk<ServiceHealthPageProps>(async () => {
  const { ServiceHealthPage: loaded } = await import("./service-health-page");
  return loaded;
});

export function ServiceHealthPage(props: ServiceHealthPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  const header = <PageHeader title={words.title} description={words.line} />;
  if (error) {
    const title = words.health.errorTitle;
    return (
      <>
        {header}
        <PartError {...{ title, error, access }} onRetry={retry} />
      </>
    );
  }
  if (view) return createElement(view, props);
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      {header}
      <ServiceHealthCardsSkeleton />
    </div>
  );
}
// J21's page in its own chunk (P147): its header and skeleton meanwhile, and its own error with Retry if the code fails to come.
