"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useToast } from "@/lib/toasts";

import { submitFailure, successToast } from "../lib/compliance-toasts";
import type { ComplianceWords } from "../lib/compliance-words";
import { submitPack } from "../store/compliance-pack-actions";
import type { PackStore } from "../store/compliance-pack-store";

type SubmitArgs = {
  store: PackStore;
  workspaceId: string;
  words: ComplianceWords;
  access: AccessWords;
  announce: (message: string) => void;
  markOwn: () => void;
};

export function useApprovalsLink(workspaceId: string) {
  const router = useRouter();
  return () => router.push(hrefFor("approvals.queue", { workspaceId }));
}

export function usePackSubmit(args: SubmitArgs) {
  const { store, workspaceId, words, access, announce } = args;
  const { show } = useToast();
  const view = useApprovalsLink(workspaceId);
  const banner = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const label = store.getState().resource.data?.label ?? "";
    if (busy) return;
    setBusy(true);
    args.markOwn();
    const outcome = await submitPack(store, workspaceId);
    setBusy(false);
    if (!outcome.ok) {
      const retry = () => void submit();
      return show(submitFailure(outcome.error, words, access, retry));
    }
    show(successToast(words.toasts.submitted, label, words, view));
    announce(fillTemplate(words.announce.submitted, { object: label }));
    requestAnimationFrame(() => banner.current?.focus());
  };
  return { busy, banner, submit: () => void submit() };
}
// G3's send for approval (G3 §7): one request with its key, the toast with View in approvals, focus on the new state banner.
