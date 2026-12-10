import { EmptyState } from "@/components/feedback/empty-state";
import { fillWords } from "@/lib/approvals";

import type { ApprovalWords } from "../lib/approval-words";
import type { ApprovalSubjectType } from "../schemas/approval-schema";

type WaitingEmptyProps = {
  words: ApprovalWords;
  type: ApprovalSubjectType | null;
  onType: (type: ApprovalSubjectType | null) => void;
  onShowOthers: () => void;
};

export function WaitingEmpty({
  words,
  type,
  onType,
  onShowOthers,
}: WaitingEmptyProps) {
  const { states } = words;
  if (type) {
    const name = words.types[type].many.toLocaleLowerCase();
    return (
      <EmptyState
        title={fillWords(states.filteredTitle, { type: name })}
        description={states.filteredLine}
        actionLabel={states.filteredAction}
        onAction={() => onType(null)}
      />
    );
  }
  return (
    <EmptyState
      title={states.emptyTitle}
      description={states.emptyLine}
      actionLabel={states.emptyAction}
      onAction={onShowOthers}
    />
  );
}
// Waiting for you when empty (E7 §8): "Nothing waits for you" with Show waiting for others, or the filtered form with Show all types.
