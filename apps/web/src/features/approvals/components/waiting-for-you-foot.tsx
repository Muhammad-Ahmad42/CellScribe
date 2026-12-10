import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import type { HomeApprovalWords } from "../lib/approval-words";

type WaitingForYouFootProps = {
  workspaceId: string;
  words: HomeApprovalWords["home"];
};

export function WaitingForYouFoot({
  workspaceId,
  words,
}: WaitingForYouFootProps) {
  return (
    <div className="-ms-3 mt-auto -mb-card-links-pull">
      <Button asChild kind="tertiary" size="sm">
        <Link href={hrefFor("approvals.queue", { workspaceId })}>
          {words.open}
          <Icon glyph={chevronRightGlyph} />
        </Link>
      </Button>
    </div>
  );
}
// The card's foot (D1 §4.2): the tertiary "Open approvals" link with its chevron, pinned to the card's foot.
