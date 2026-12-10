"use client";

import { approvalReasonCodeValues } from "@cellscribe/contracts";
import { useState } from "react";

import {
  IDLE_REJECT,
  type RejectClose,
  type RejectStatus,
  type RejectValues,
  rejectOutcome,
  useRejectDraft,
} from "@/lib/approvals";
import { fillTemplate } from "@/lib/format";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { ComplianceWords } from "../lib/compliance-words";
import type {
  CompliancePack,
  PackDecision,
} from "../schemas/compliance-pack-schema";

export type PackDecideCall = (
  body: PackDecision,
) => Promise<WriteOutcome<CompliancePack>>;

function rejection(hash: string, values: RejectValues): PackDecision | null {
  const code = approvalReasonCodeValues.find(
    (each) => each === values.reasonCode,
  );
  if (!code) return null;
  const note = values.note.trim();
  return {
    decision: "rejected",
    content_hash: hash,
    reason_code: code,
    ...(note ? { note } : {}),
  };
}

export function usePackReject(
  pack: CompliancePack,
  decide: PackDecideCall,
  words: ComplianceWords,
  close: (decided: boolean) => void,
) {
  const draft = useRejectDraft(pack.approval?.id ?? pack.id);
  const { show } = useToast();
  const [status, setStatus] = useState<RejectStatus>(IDLE_REJECT);
  const settle = (reason: RejectClose | null) => {
    draft.drop();
    const object = words.toasts.object;
    if (reason === "decided")
      show({
        tone: "status",
        message: fillTemplate(words.toasts.decideTaken, { object }),
      });
    if (reason === "forbidden")
      show({
        tone: "alert",
        message: fillTemplate(words.toasts.decideForbidden, { object }),
      });
    close(reason === null);
  };
  const submit = async (values: RejectValues) => {
    const body = rejection(pack.content_hash, values);
    if (!body) return;
    setStatus({ kind: "sending" });
    const outcome = await decide(body);
    if (outcome.ok) return settle(null);
    const result = rejectOutcome(outcome.error);
    if (result.close) return settle(result.close);
    setStatus(result.status);
  };
  return { status, draft, submit };
}
// O7 opened from G3 (G3 §9): the reason and note sent with the pack's hash; 409 and 403 close it with their toasts, the rest stay.
