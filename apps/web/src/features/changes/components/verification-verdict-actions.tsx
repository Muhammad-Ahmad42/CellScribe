"use client";

import { ActionButton } from "@/components/ui/action-button";

import type { Verification } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type VerificationVerdictActionsProps = {
  verification: Verification;
  busy: "accept" | "rerun" | null;
  words: VerificationWords;
  onAccept: () => void;
  onRerun: () => void;
};

function reasonOf(verification: Verification, action: "accept" | "rerun") {
  const found = verification.withheld_actions.find(
    (item) => item.action === action,
  );
  return found?.reason;
}

export function VerificationVerdictActions(
  props: VerificationVerdictActionsProps,
) {
  const { verification, busy, words } = props;
  const allowed = verification.allowed_actions;
  const offered = (action: "accept" | "rerun") =>
    allowed.includes(action) || reasonOf(verification, action) !== undefined;
  const showAccept = offered("accept") && verification.accepted === null;
  return (
    <div className="flex flex-col gap-2">
      {showAccept ? (
        <ActionButton
          kind="primary"
          block
          allowed={allowed.includes("accept")}
          reason={reasonOf(verification, "accept")}
          loading={busy === "accept"}
          onClick={props.onAccept}
        >
          {words.verdict.accept}
        </ActionButton>
      ) : null}
      {offered("rerun") ? (
        <ActionButton
          kind="secondary"
          block
          allowed={allowed.includes("rerun") && busy === null}
          reason={reasonOf(verification, "rerun")}
          loading={busy === "rerun"}
          onClick={props.onRerun}
        >
          {words.verdict.rerun}
        </ActionButton>
      ) : null}
    </div>
  );
}
// The Verdict card's actions (D10 §7): Accept verdict and Run again, each from allowed_actions, disabled with the API's reason.
