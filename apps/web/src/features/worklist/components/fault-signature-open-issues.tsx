"use client";

import { ActionButton } from "@/components/ui/action-button";
import { useCan, useWorkspace } from "@/lib/session";

import { fillWords } from "../lib/format-figures";
import type { FaultSignatureWords } from "../lib/fault-signature-words";

type FaultSignatureOpenIssuesProps = {
  workspaceId: string;
  words: FaultSignatureWords;
  label?: string;
  onOpen: () => void;
};

export function FaultSignatureOpenIssues({
  workspaceId,
  words,
  label,
  onOpen,
}: FaultSignatureOpenIssuesProps) {
  const allowed = useCan("issues.read");
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  return (
    <ActionButton
      kind="tertiary"
      size="sm"
      allowed={allowed}
      reason={fillWords(words.shared.noAccess, { workspace })}
      aria-label={label}
      onClick={onOpen}
    >
      {words.own.openIssues}
    </ActionButton>
  );
}
// "Open issues" (D7 §7): opens a rule's panel on its issues; without issues.read it stays focusable and says why.
