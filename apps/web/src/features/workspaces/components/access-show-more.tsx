"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import type { MoreState } from "../store/memberships-store";

type AccessShowMoreProps = {
  words: WorkspaceAccessWords["more"];
  access: AccessWords;
  more: MoreState;
  onMore: () => void;
};

export function AccessShowMore(props: AccessShowMoreProps) {
  const { words, access, more, onMore } = props;
  if (more.status === "error") {
    return (
      <PartError
        nested
        title={words.failed}
        error={more.error}
        access={access}
        onRetry={onMore}
      />
    );
  }
  return (
    <Button
      kind="tertiary"
      size="sm"
      className="-ms-3"
      loading={more.status === "loading"}
      onClick={onMore}
    >
      {words.show}
    </Button>
  );
}
// "Show more" in I2's footer row (I2 §7): the next 50 join the end; a failure shows "Couldn't load more people." with Retry.
