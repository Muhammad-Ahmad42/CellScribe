"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { createChunk, useChunk } from "@/lib/chunks";

import { AuditChainSkeleton } from "./audit-chain-skeleton";
import { AuditEventsSkeleton } from "./audit-events-skeleton";
import type { AuditLogPageProps } from "./audit-log-page";

const page = createChunk<AuditLogPageProps>(async () => {
  const { AuditLogPage: loaded } = await import("./audit-log-page");
  return loaded;
});

export function AuditLogPage(props: AuditLogPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  const header = <PageHeader title={words.title} description={words.line} />;
  if (error) {
    const title = words.events.errorTitle;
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
      <AuditChainSkeleton words={words} />
      <AuditEventsSkeleton />
    </div>
  );
}
// J14's page in its own chunk (P147): its header and skeleton meanwhile, and its own error with Retry if the code fails to come.
