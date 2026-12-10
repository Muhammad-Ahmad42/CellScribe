"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { Banner } from "@/components/ui/banner";
import { infoGlyph } from "@/components/ui/icons";
import { useZoneClock } from "@/lib/reads";

import { useKnowledgeAdd } from "../hooks/use-knowledge-add";
import { useKnowledgeDocuments } from "../hooks/use-knowledge-documents";
import { useKnowledgeQuery } from "../hooks/use-knowledge-query";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeAddButton } from "./knowledge-add-button";
import { KnowledgeAddPanel } from "./knowledge-add-panel";
import { KnowledgeFailure } from "./knowledge-failure";
import { KnowledgePanel } from "./knowledge-panel";
import { KnowledgeSearchRow } from "./knowledge-search-row";

export type KnowledgePageProps = {
  workspaceId: string;
  words: KnowledgeWords;
  access: AccessWords;
};

const refocusAdd = () =>
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>("[data-knowledge-add]")?.focus(),
  );

export function KnowledgePage({
  workspaceId,
  words,
  access,
}: KnowledgePageProps) {
  const query = useKnowledgeQuery();
  const documents = useKnowledgeDocuments(workspaceId, query.filters);
  const clock = useZoneClock(workspaceId);
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    refocusAdd();
  };
  const add = useKnowledgeAdd({
    workspaceId,
    words,
    onAdded: () => {
      documents.retry();
      close();
    },
  });
  const { resource } = documents;
  if (showsInPlace(resource.error)) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <KnowledgeFailure
        {...failure}
        error={resource.error}
        access={access}
        onRetry={documents.retry}
      />
    );
  }
  const list = resource.data;
  const reason = list?.withheld_actions[0]?.reason ?? words.addReason;
  return (
    <>
      <PageHeader
        title={words.title}
        description={words.line}
        actions={
          <KnowledgeAddButton
            kind="primary"
            className="max-tablet:w-full"
            label={words.add}
            reason={reason}
            onAdd={() => setOpen(true)}
          />
        }
        className="max-tablet:[&>div:last-child]:w-full"
      />
      <KnowledgeSearchRow
        words={words}
        query={query}
        total={list ? list.total : null}
      />
      {open ? (
        <KnowledgeAddPanel words={words} add={add} onClose={close} />
      ) : null}
      {list && list.indexing > 0 ? (
        <Banner tone="info" icon={infoGlyph}>
          <strong>{words.banner.lead}</strong> {words.banner.body}
        </Banner>
      ) : null}
      <KnowledgePanel
        {...{ workspaceId, words, access, clock, reason, query, documents }}
        onAdd={() => setOpen(true)}
      />
    </>
  );
}
// D12 Knowledge base (D12 §4): the header with "Add a document", the search row, the add panel, the indexing banner and the table.
