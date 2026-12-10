"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";

import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ListChange } from "../schemas/recipient-list-admin-schema";

type RecipientListChangeActionsProps = {
  change: ListChange;
  words: RecipientListWords;
  busy: "approve" | "withdraw" | null;
  onApprove: () => void;
  onReject: () => void;
  onWithdraw: () => void;
};

const reasonOf = (change: ListChange, action: string) =>
  change.withheld_actions.find((each) => each.action === action)?.reason;

export function RecipientListChangeActions(
  props: RecipientListChangeActionsProps,
) {
  const { change, words, busy } = props;
  const { change: own } = words;
  const can = (action: "approve" | "reject" | "withdraw") =>
    change.allowed_actions.includes(action) && busy === null;
  const shows = (action: "approve" | "reject") =>
    change.allowed_actions.includes(action) || reasonOf(change, action);
  return (
    <div className="flex flex-wrap gap-2 max-tablet:flex-col">
      {shows("approve") ? (
        <ActionButton
          kind="primary"
          allowed={can("approve")}
          reason={reasonOf(change, "approve")}
          loading={busy === "approve"}
          onClick={props.onApprove}
        >
          {own.approve}
        </ActionButton>
      ) : null}
      {shows("reject") ? (
        <ActionButton
          kind="danger-quiet"
          allowed={can("reject")}
          reason={reasonOf(change, "reject")}
          onClick={props.onReject}
        >
          {own.reject}
        </ActionButton>
      ) : null}
      {change.allowed_actions.includes("withdraw") ? (
        <Button
          kind="tertiary"
          loading={busy === "withdraw"}
          disabled={busy !== null}
          onClick={props.onWithdraw}
        >
          {own.withdraw}
        </Button>
      ) : null}
    </div>
  );
}
// The waiting change's actions (J11 §4, §9): Approve and Reject as allowed, with the reason; Withdraw at once, with no O13.
