"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { penLineGlyph, sendAltGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { runActionAccess } from "../lib/run-action-access";
import type { ReplyWords } from "../lib/reply-words";
import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";
import type { ReplyPending } from "./reply-actions";

type RunDraftActionsProps = {
  run: AgentRun;
  replyId: string;
  label: string;
  words: RunWords;
  actions: ReplyWords["actions"];
  workspaceId: string;
  pending: ReplyPending;
  onApprove: () => void;
  onReject: (trigger: HTMLElement) => void;
};

const FULL = "max-tablet:w-full";

export function RunDraftActions(props: RunDraftActionsProps) {
  const { run, replyId, label, words, actions, pending } = props;
  const canReview = useCan("replies.read");
  const access = (action: "approve" | "reject") => {
    const { allowed, reason } = runActionAccess(run, action, actions);
    return { allowed: allowed && pending === null, reason };
  };
  const named = { label };
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-card-actions">
      <ActionButton
        kind="primary"
        icon={sendAltGlyph}
        className={FULL}
        aria-label={fillTemplate(words.draft.approveName, named)}
        {...access("approve")}
        loading={pending === "approve"}
        onClick={props.onApprove}
      >
        {actions.approve}
      </ActionButton>
      {canReview ? (
        <Button asChild kind="secondary" className={FULL}>
          <Link
            href={hrefFor("emailAgent.reply", {
              workspaceId: props.workspaceId,
              replyId,
            })}
            aria-label={fillTemplate(words.draft.reviewName, named)}
          >
            <Icon glyph={penLineGlyph} />
            {words.draft.review}
          </Link>
        </Button>
      ) : (
        <ActionButton
          allowed={false}
          reason={words.draft.noReview}
          icon={penLineGlyph}
          className={FULL}
        >
          {words.draft.review}
        </ActionButton>
      )}
      <span className="flex-1 max-tablet:hidden" />
      <ActionButton
        kind="danger-quiet"
        className={FULL}
        aria-label={fillTemplate(words.draft.rejectName, named)}
        {...access("reject")}
        loading={pending === "reject"}
        onClick={(event) => props.onReject(event.currentTarget)}
      >
        {actions.reject}
      </ActionButton>
    </div>
  );
}
// The draft's actions on F3 (F3 §7): "Approve and send", "Review the reply" and "Reject", each with the reason it is off when it is.
