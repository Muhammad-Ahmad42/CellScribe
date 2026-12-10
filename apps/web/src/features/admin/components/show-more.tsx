"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";

import type { PageWords } from "../lib/page-words";
import type { MoreState } from "../store/invitations-store";

type ShowMoreProps = {
  words: PageWords["more"];
  access: AccessWords;
  more: MoreState;
  onMore: () => Promise<void>;
};

export function ShowMore({ words, access, more, onMore }: ShowMoreProps) {
  if (more.status === "error") {
    return (
      <PartError
        title={words.failed}
        error={more.error}
        access={access}
        onRetry={() => void onMore()}
      />
    );
  }
  return (
    <Button
      kind="tertiary"
      size="sm"
      className="-ms-3"
      loading={more.status === "loading"}
      onClick={() => void onMore()}
    >
      {words.show}
    </Button>
  );
}
// "Show more" in B6's footer row (B6 §4, §7): the next 50 join the end; a failure shows its error with Retry.
