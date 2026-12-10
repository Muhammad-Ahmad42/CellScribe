"use client";

import { useId } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import { RuleRow } from "@/components/ui/rule-row";
import { formatCount } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { OperationsWords } from "../lib/operations-words";
import type { Operations } from "../schemas/operations-schema";
import { OperationsPart } from "./operations-part";
import { OperationsSideLink } from "./operations-side-link";

type RepliesCardProps = {
  workspaceId: string;
  view: Operations;
  words: OperationsWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function OperationsRepliesCard(props: RepliesCardProps) {
  const { workspaceId, view, words, access, onRetry } = props;
  const titleId = useId();
  const canOpen = useCan("replies.read", { workspaceId });
  const replies = view.replies.value;
  return (
    <OperationsPart
      part={view.replies}
      title={words.loadFailed}
      {...{ access, onRetry }}
    >
      <Card asChild padding="screen" className="flex flex-col gap-card-tight">
        <section aria-labelledby={titleId}>
          <h2 id={titleId} className="text-card-heading">
            {words.replies.title}
          </h2>
          <dl>
            <RuleRow
              described
              item={words.replies.own}
              approver={formatCount(replies?.sent_on_its_own ?? 0)}
            />
            <RuleRow
              described
              item={words.replies.approved}
              approver={formatCount(replies?.approved_then_sent ?? 0)}
            />
          </dl>
          {canOpen ? (
            <OperationsSideLink
              href={hrefFor("emailAgent.replies", { workspaceId })}
            >
              {words.replies.open}
            </OperationsSideLink>
          ) : null}
        </section>
      </Card>
    </OperationsPart>
  );
}
// H3's Replies card (H3 §4): replies sent on their own and approved, then sent, with a link to F6 for a person who may read them.
