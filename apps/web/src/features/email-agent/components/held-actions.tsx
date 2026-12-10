"use client";

import { ActionButton } from "@/components/ui/action-button";

import { heldAccess } from "../lib/held-access";
import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import type { HeldWrite } from "../store/quarantine-actions";
import { HeldAllow } from "./held-allow";
import { HeldDelete } from "./held-delete";

type HeldActionsProps = {
  email: QuarantinedEmail;
  words: QuarantineWords;
  address: string;
  pending: HeldWrite | null;
  onAct: (action: HeldWrite) => void;
};

const FULL = "max-tablet:w-full";

export function HeldActions(props: HeldActionsProps) {
  const { email, words, address, pending, onAct } = props;
  const access = (action: "release" | "allow_sender" | "delete") => {
    const { allowed, reason } = heldAccess(email, action, words.actions);
    return { allowed: allowed && pending === null, reason };
  };
  const remove = access("delete");
  const allow = access("allow_sender");
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-card-actions">
      <ActionButton
        kind="primary"
        className={FULL}
        {...access("release")}
        loading={pending === "release"}
        onClick={() => onAct("release")}
      >
        {words.actions.release}
      </ActionButton>
      <HeldAllow
        {...{ words, address }}
        allowed={allow.allowed}
        reason={allow.reason}
        busy={pending === "allow"}
        onAllow={() => onAct("allow")}
      />
      <span className="flex-1 max-tablet:hidden" />
      <HeldDelete
        {...{ words, address }}
        allowed={remove.allowed}
        reason={remove.reason}
        busy={pending === "delete"}
        onDelete={() => onAct("delete")}
      />
    </div>
  );
}
// The panel's actions (F7 §4.2, §7): "Release for processing", "Add the sender to the allowlist" and Delete, each disabled with its reason.
