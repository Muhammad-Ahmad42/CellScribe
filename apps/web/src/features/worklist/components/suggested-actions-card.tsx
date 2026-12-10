"use client";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Checkbox } from "@/components/ui/checkbox";
import { hrefFor } from "@/lib/navigation";

import type { IssueWords } from "../lib/issue-words";
import type { Note } from "../lib/worklist-types";
import { GatedLink } from "./gated-link";

type SuggestedActionsCardProps = {
  workspaceId: string;
  note: Note;
  words: IssueWords;
  selected: (id: string) => boolean;
  onToggle: (id: string, on: boolean) => void;
};

export function SuggestedActionsCard({
  workspaceId,
  note,
  words,
  selected,
  onToggle,
}: SuggestedActionsCardProps) {
  const { own } = words;
  const may = note.allowed_actions.includes("select_actions");
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-label={own.actions}>
        <CardHead title={own.actions}>
          <span className="text-meta text-text-muted">{own.actionsHint}</span>
        </CardHead>
        {note.actions.length === 0 ? (
          <GatedLink
            workspaceId={workspaceId}
            capability="library_actions.read"
            href={hrefFor("settings.actionLibrary", { workspaceId })}
            words={words.shared}
            kind="tertiary"
            size="sm"
            className="-ms-3 self-start"
          >
            {own.openLibrary}
          </GatedLink>
        ) : (
          note.actions.map((item) => (
            <Checkbox
              key={item.id}
              align="start"
              className="has-disabled:text-text"
              checked={selected(item.id)}
              disabled={!may || !item.allowed}
              onChange={(event) => onToggle(item.id, event.target.checked)}
              label={
                <span className="flex flex-col">
                  <span>{item.title}</span>
                  <span className="text-meta text-text-muted">
                    {item.allowed
                      ? [item.owner, item.reference].filter(Boolean).join(" · ")
                      : item.reason}
                  </span>
                </span>
              }
            />
          ))
        )}
        {note.actions.length ? (
          <span className="text-meta text-text-muted">{own.actionsFoot}</span>
        ) : null}
      </section>
    </Card>
  );
}
// D4's Suggested actions (D4 §4.1, §7): library actions ticked into the note, each with its owner and procedure, or why it cannot be.
