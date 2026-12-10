"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { useZoneClock } from "@/lib/reads";

import { useSentExport } from "../hooks/use-sent-export";
import { useSentReplies } from "../hooks/use-sent-replies";
import { useSentRepliesQuery } from "../hooks/use-sent-replies-query";
import { exportFiltersOf } from "../lib/sent-replies-query";
import type { SentWords } from "../lib/sent-replies-words";
import { EmailsFailure } from "./emails-failure";
import { ExportRepliesButton } from "./export-replies-button";
import { SentRepliesPanel } from "./sent-replies-panel";

export type SentRepliesPageProps = {
  workspaceId: string;
  words: SentWords;
  access: AccessWords;
};

export function SentRepliesPage({
  workspaceId,
  words,
  access,
}: SentRepliesPageProps) {
  const query = useSentRepliesQuery();
  const sent = useSentReplies(workspaceId, query.filters);
  const exporter = useSentExport(workspaceId, words, access);
  const clock = useZoneClock(workspaceId);
  const { error, status } = sent.resource;
  if (showsInPlace(error)) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <EmailsFailure {...failure} {...{ error, access }} onRetry={sent.retry} />
    );
  }
  const exportButton = (
    <ExportRepliesButton
      words={words}
      allowed={status !== "empty"}
      pending={exporter.pending}
      onExport={() => void exporter.start(exportFiltersOf(query.filters))}
    />
  );
  return (
    <>
      <PageHeader
        title={words.title}
        description={words.line}
        actions={exportButton}
      />
      <SentRepliesPanel
        {...{ workspaceId, words, access, clock, query, sent }}
        exported={exporter.heard}
      />
    </>
  );
}
// F6 Sent replies (F6 §4): the plain header with "Export the list" and the replies frame; A8 or A9 in place on a 403 or 404.
