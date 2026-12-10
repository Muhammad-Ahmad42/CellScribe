"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";

import type { ApprovalWords } from "../lib/approval-words";
import type { MoreState } from "../store/approvals-store";

type ShowMoreProps = {
  words: ApprovalWords;
  access: AccessWords;
  more: MoreState;
  hasMore: boolean;
  onMore: () => void;
};

export function ShowMore({
  words,
  access,
  more,
  hasMore,
  onMore,
}: ShowMoreProps) {
  if (more.status === "error") {
    return (
      <PartError
        title={words.card.moreFailed}
        error={more.error}
        access={access}
        onRetry={onMore}
      />
    );
  }
  if (!hasMore) return null;
  return (
    <Button
      kind="tertiary"
      size="sm"
      className="self-start"
      loading={more.status === "loading"}
      onClick={onMore}
    >
      {words.card.showMore}
    </Button>
  );
}
// "Show more" under the last card or row (E7 §7): the next 50 join the end; a failure shows its error with Retry.
