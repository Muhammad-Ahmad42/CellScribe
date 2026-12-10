import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import type { OperationsWords } from "../lib/operations-words";

type EmailsHeadProps = {
  workspaceId: string;
  titleId: string;
  canOpen: boolean;
  words: OperationsWords;
};

export function OperationsEmailsHead(props: EmailsHeadProps) {
  const { workspaceId, titleId, canOpen, words } = props;
  return (
    <div className="flex items-center justify-between gap-2 ps-card-inline pe-4 pt-card-head-start pb-3">
      <h2 id={titleId} className="text-card-heading">
        {words.emails.title}
      </h2>
      {canOpen ? (
        <Button asChild kind="tertiary" size="sm">
          <Link href={hrefFor("emailAgent.emails", { workspaceId })}>
            {words.emails.open}
            <Icon glyph={chevronRightGlyph} />
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
// The head of H3's Emails by type card (H3 §4, §7): the title and the link to F2, hidden without the capability.
