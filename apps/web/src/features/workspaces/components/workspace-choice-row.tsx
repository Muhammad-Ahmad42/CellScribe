"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";
import { ChoiceRow } from "@/components/ui/choice-row";
import { Pill } from "@/components/ui/pill";

import type { ChooseWords } from "../lib/setup-words";
import type { WorkspaceChoice } from "../lib/workspace-choices";
import { WorkspaceMark } from "./workspace-mark";

type WorkspaceChoiceRowProps = {
  choice: WorkspaceChoice;
  words: ChooseWords;
  onOpen: (choice: WorkspaceChoice) => void;
};

export function WorkspaceChoiceRow({
  choice,
  words,
  onOpen,
}: WorkspaceChoiceRowProps) {
  const { text, tip } = useCutText();
  return (
    <Tooltip content={choice.name} describes={false} {...tip}>
      <ChoiceRow
        href={choice.startRoute}
        title={choice.name}
        titleRef={text}
        description={choice.role ?? undefined}
        mark={<WorkspaceMark name={choice.name} />}
        pill={choice.current ? <Pill>{words.lastVisited}</Pill> : undefined}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey) return;
          if (event.shiftKey || event.altKey) return;
          event.preventDefault();
          onOpen(choice);
        }}
      />
    </Tooltip>
  );
}
// One row of B4 (B4 §4): the mark, the name over the role, the last visited pill and a chevron; the cut name in a Tooltip (B58).
