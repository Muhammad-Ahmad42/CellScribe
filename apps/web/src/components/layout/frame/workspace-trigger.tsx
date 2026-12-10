"use client";

import { WorkspaceButton } from "@/components/layout/workspace-button";

import { fillWords, type FrameWords } from "./frame-words";

type WorkspaceTriggerProps = { name: string; words: FrameWords };

export function WorkspaceTrigger({ name, words }: WorkspaceTriggerProps) {
  const label = fillWords(words.switchWorkspace, { workspace: name });
  return (
    <>
      <WorkspaceButton
        compact
        name={name}
        label={label}
        aria-haspopup="dialog"
        className="tablet:hidden"
      />
      <WorkspaceButton
        name={name}
        label={label}
        className="hidden tablet:inline-flex"
      />
    </>
  );
}
// The workspace button until O1 fills its slot: the mark alone on phones, the mark and the name from 768 (C1 §9).
