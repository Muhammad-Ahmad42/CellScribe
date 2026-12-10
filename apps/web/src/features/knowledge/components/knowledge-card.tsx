"use client";

import { useId, useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";

import type { DocumentView } from "../lib/knowledge-view";
import type { KnowledgeWords } from "../lib/knowledge-words";
import { KnowledgeCitations } from "./knowledge-citations";
import { KnowledgeDisclosure } from "./knowledge-disclosure";
import { KnowledgeDocumentCell } from "./knowledge-document-cell";

type KnowledgeCardProps = {
  workspaceId: string;
  view: DocumentView;
  words: KnowledgeWords;
  access: AccessWords;
};

export function KnowledgeCard(props: KnowledgeCardProps) {
  const { workspaceId, view, words, access } = props;
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <Card
      tone="flat"
      nested
      data-knowledge-row={view.id}
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <KnowledgeDocumentCell view={view} words={words} />
      <span className="text-meta text-text-muted">{view.added}</span>
      <span className="text-secondary tabular-nums">{view.cited}</span>
      <KnowledgeDisclosure
        open={open}
        controls={panel}
        openLabel={words.row.open}
        closeLabel={words.row.close}
        onToggle={() => setOpen((held) => !held)}
        className="self-start"
      />
      {open ? (
        <div id={panel}>
          <KnowledgeCitations
            workspaceId={workspaceId}
            documentId={view.id}
            words={words}
            access={access}
          />
        </div>
      ) : null}
    </Card>
  );
}
// One document on a phone (D12 §10; the Tables board): title and kind pill, passage, added by, cited in, and the disclosure.
