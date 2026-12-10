"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { createChunk, useChunk } from "@/lib/chunks";

import type { NotificationPreferencesPageProps } from "./notification-preferences-page";
import { NotificationPreferencesSkeleton } from "./notification-preferences-skeleton";

const page = createChunk<NotificationPreferencesPageProps>(async () => {
  const loaded = await import("./notification-preferences-page");
  return loaded.NotificationPreferencesPage;
});

export function NotificationPreferencesPage(
  props: NotificationPreferencesPageProps,
) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  const header = <PageHeader title={words.title} description={words.line} />;
  if (error) {
    return (
      <>
        {header}
        <PartError title={words.error} {...{ error, access }} onRetry={retry} />
      </>
    );
  }
  if (view) return createElement(view, props);
  return (
    <>
      {header}
      <Card padding="none" aria-busy="true" className="pt-card-head-start">
        <NotificationPreferencesSkeleton />
      </Card>
    </>
  );
}
// J2 in its chunk (P147): the header and skeleton rows meanwhile, its own error with Retry if the code fails to load.
