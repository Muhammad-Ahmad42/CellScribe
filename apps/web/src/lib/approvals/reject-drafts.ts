"use client";

import { useMemo } from "react";

import { useDraft } from "@/lib/drafts";

import {
  EMPTY_REJECT,
  rejectDraftSchema,
  type RejectValues,
} from "./reject-form";

export type RejectDraft = {
  draft: RejectValues | null;
  keep(values: RejectValues): void;
  drop(): void;
};

export function useRejectDraft(approvalId: string | null): RejectDraft {
  const form = approvalId && `reject ${approvalId}`;
  const { saved, keep, drop } = useDraft(form, rejectDraftSchema);
  return useMemo(() => {
    const empty = ({ reasonCode, note }: RejectValues) =>
      reasonCode === EMPTY_REJECT.reasonCode && note === EMPTY_REJECT.note;
    return {
      draft: saved,
      keep: (values) => void (empty(values) ? drop() : keep(values)),
      drop: () => void drop(),
    };
  }, [saved, keep, drop]);
}
// O7's drafts (P35, B61): what was typed per approval, in this tab, until a rejection clears it.
