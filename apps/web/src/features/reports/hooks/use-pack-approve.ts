"use client";

import { useRef, useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { type SendDecide, sendClosesOnFailure } from "@/lib/approvals";
import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import { decisionFailure, successToast } from "../lib/compliance-toasts";
import type { ComplianceWords } from "../lib/compliance-words";
import type { PackDecision } from "../schemas/compliance-pack-schema";
import { decidePack } from "../store/compliance-pack-actions";
import type { PackStore } from "../store/compliance-pack-store";
import { useApprovalsLink } from "./use-pack-submit";

export type DecideArgs = {
  store: PackStore;
  workspaceId: string;
  words: ComplianceWords;
  access: AccessWords;
  announce: (message: string) => void;
  markOwn: () => void;
};

export function usePackApprove(args: DecideArgs) {
  const { store, workspaceId, words, access, announce } = args;
  const { show } = useToast();
  const view = useApprovalsLink(workspaceId);
  const [changed, setChanged] = useState(false);
  const label = useRef("");
  const decide = (body: PackDecision) => {
    args.markOwn();
    return decidePack(store, workspaceId, body);
  };
  const approve: SendDecide = async (contentHash) => {
    const outcome = await decide({
      decision: "approved",
      content_hash: contentHash,
    });
    const object = label.current;
    if (outcome.ok) {
      show(successToast(words.toasts.approved, object, words, view));
      announce(fillTemplate(words.announce.approved, { object }));
      return { ok: true, data: null };
    }
    if (outcome.error.status === 412) setChanged(true);
    const retry = () => void approve(contentHash);
    const links = { view, retry };
    const toast = decisionFailure(outcome.error, words, access, links);
    if (toast && sendClosesOnFailure(outcome.error)) show(toast);
    return outcome;
  };
  const begin = (shown: string) => {
    label.current = shown;
    setChanged(false);
  };
  return { approve, decide, changed, begin };
}
// G3's decision on the pack (G3 §7): the approval with the hash O6 showed, its toast and announcement; a 412 marks the pack changed.
