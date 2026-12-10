"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";

import { EMPTY_ADD_ID } from "../lib/action-library-ids";
import type { ActionLibraryWords } from "../lib/action-library-words";

type EmptyProps = {
  words: ActionLibraryWords;
  allowed: boolean;
  reason: string | undefined;
  onAdd: () => void;
};

export function ActionLibraryEmpty({
  words,
  allowed,
  reason,
  onAdd,
}: EmptyProps) {
  return (
    <Card padding="screen" className="flex flex-col items-start gap-2">
      <span className="font-semibold">{words.empty.title}</span>
      <span className="text-meta text-text-muted">{words.empty.line}</span>
      <ActionButton
        id={EMPTY_ADD_ID}
        size="sm"
        allowed={allowed}
        reason={reason}
        onClick={onAdd}
      >
        {words.add}
      </ActionButton>
    </Card>
  );
}
// J13's empty library (J13 §8, P12): the in-card empty state with "Add an action", disabled with its reason without manage.
