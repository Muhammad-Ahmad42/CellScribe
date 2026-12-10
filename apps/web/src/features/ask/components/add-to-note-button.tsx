"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { fillTemplate, formatShortDay } from "@/lib/format";

import type { CurrentAnswer } from "../hooks/use-current-answer";
import type { AskWords } from "../lib/ask-words";
import type { IssueCitation } from "../schemas/question";

type AddToNoteButtonProps = {
  current: CurrentAnswer;
  adding: boolean;
  words: AskWords["note"];
  onAdd: (citation: IssueCitation) => void;
};

const choiceOf = (issue: IssueCitation) =>
  `${issue.cell_name} · ${issue.kpi_name} · ${formatShortDay(issue.day)}`;

function reasonOf(current: CurrentAnswer, words: AskWords["note"]) {
  if (!current.checked) return words.heldBack;
  if (current.editable.length > 0) return null;
  return current.withheldReason ?? words.noCandidate;
}

export function AddToNoteButton(props: AddToNoteButtonProps) {
  const { current, adding, words, onAdd } = props;
  const reason = reasonOf(current, words);
  const [only, ...more] = current.editable;
  if (reason || !only) {
    return (
      <ActionButton size="sm" allowed={false} reason={reason}>
        {words.add}
      </ActionButton>
    );
  }
  if (more.length === 0) {
    const target = fillTemplate(words.target, { cellName: only.cell_name });
    return (
      <DeferredTooltip content={target}>
        <Button size="sm" loading={adding} onClick={() => onAdd(only)}>
          {words.add}
        </Button>
      </DeferredTooltip>
    );
  }
  return (
    <Menu
      label={words.menu}
      align="start"
      trigger={
        <Button size="sm" loading={adding}>
          {words.add}
        </Button>
      }
    >
      {current.editable.map((issue) => (
        <MenuItem key={issue.id} onSelect={() => onAdd(issue)}>
          {choiceOf(issue)}
        </MenuItem>
      ))}
    </Menu>
  );
}
// "Add to note" (D11 §7, Q3): one note acts at once and names it; several open a Menu; withheld with the API's reason or held back.
