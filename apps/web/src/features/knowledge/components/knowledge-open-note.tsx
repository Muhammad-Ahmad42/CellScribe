"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { KnowledgeWords } from "../lib/knowledge-words";
import type { KnowledgeCitation } from "../schemas/knowledge-schema";

type KnowledgeOpenNoteProps = {
  workspaceId: string;
  citation: KnowledgeCitation;
  words: KnowledgeWords["row"];
};

export function KnowledgeOpenNote(props: KnowledgeOpenNoteProps) {
  const { workspaceId, citation, words } = props;
  const allowed = useCan("issues.read");
  const { issue_id: issueId, note_id: note } = citation;
  if (!allowed) {
    return (
      <ActionButton
        allowed={false}
        kind="tertiary"
        size="sm"
        reason={words.openNoteReason}
      >
        {words.openNote}
      </ActionButton>
    );
  }
  const href = hrefFor("worklist.issue", { workspaceId, issueId }, { note });
  return (
    <Button asChild kind="tertiary" size="sm">
      <Link href={href}>{words.openNote}</Link>
    </Button>
  );
}
// D12's "Open note" (D12 §7): D4 for the issue with ?note=, or disabled with its reason when issues.read is missing.
