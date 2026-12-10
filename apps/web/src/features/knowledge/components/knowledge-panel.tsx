"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import { pluralTemplate, type ZoneClock } from "@/lib/format";

import type { KnowledgeDocumentsView } from "../hooks/use-knowledge-documents";
import type { KnowledgeQuery } from "../hooks/use-knowledge-query";
import { documentView } from "../lib/knowledge-view";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeBody } from "./knowledge-body";

type KnowledgePanelProps = {
  workspaceId: string;
  words: KnowledgeWords;
  access: AccessWords;
  clock: ZoneClock;
  reason: string;
  query: KnowledgeQuery;
  documents: KnowledgeDocumentsView;
  onAdd: () => void;
};

export function KnowledgePanel(props: KnowledgePanelProps) {
  const { workspaceId, words, access, clock, reason, query, documents } = props;
  const { resource, more } = documents;
  const list = resource.data;
  const rows = (list?.rows ?? []).map((row) =>
    documentView(row, clock.zone, words),
  );
  const forms = query.q ? words.search.match : words.search.count;
  return (
    <Card
      padding="none"
      className="flex flex-col overflow-hidden"
      aria-busy={resource.status === "loading" || undefined}
    >
      <KnowledgeBody
        {...{ workspaceId, words, access, resource, rows, more, reason }}
        q={query.q}
        onClear={() => query.search("")}
        onAdd={props.onAdd}
        onRetry={documents.retry}
        onMore={documents.showMore}
      />
      <p role="status" className="sr-only">
        {list ? pluralTemplate(forms, list.total) : ""}
      </p>
    </Card>
  );
}
// D12's frame (D12 §4): the body and the one polite line with the count, or "{count} documents match" with a search.
