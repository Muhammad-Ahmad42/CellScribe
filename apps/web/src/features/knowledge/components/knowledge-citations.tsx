"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";
import { displayName } from "@/lib/format";

import { useKnowledgeCitations } from "../hooks/use-knowledge-citations";
import { citationDay } from "../lib/knowledge-view";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeOpenNote } from "./knowledge-open-note";

type KnowledgeCitationsProps = {
  workspaceId: string;
  documentId: string;
  words: KnowledgeWords;
  access: AccessWords;
};

export function KnowledgeCitations(props: KnowledgeCitationsProps) {
  const { workspaceId, documentId, words, access } = props;
  const { resource, retry } = useKnowledgeCitations(workspaceId, documentId);
  if (resource.status === "error") {
    return (
      <PartError
        nested
        title={words.row.error}
        error={resource.error}
        access={access}
        onRetry={retry}
      />
    );
  }
  const rows = resource.data?.data;
  if (!rows) {
    return (
      <div
        aria-busy="true"
        aria-label={words.row.loading}
        className="flex flex-col gap-2"
      >
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    );
  }
  if (!rows.length) {
    return <p className="text-meta text-text-muted">{words.row.none}</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((citation) => (
        <li
          key={citation.note_id}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <span className="flex min-w-0 flex-col">
            <span className="text-secondary font-medium">
              {citationDay(citation, words)}
            </span>
            <span className="text-meta wrap-anywhere text-text-muted">
              {displayName(citation.excerpt)}
            </span>
          </span>
          <KnowledgeOpenNote
            workspaceId={workspaceId}
            citation={citation}
            words={words.row}
          />
        </li>
      ))}
    </ul>
  );
}
// D12's citation list (D12 §4, §8): where one document was cited, each with "Open note" to D4, failing in place with Retry.
