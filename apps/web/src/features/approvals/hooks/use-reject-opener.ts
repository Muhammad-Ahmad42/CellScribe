"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { isRejectSubject } from "@/lib/approvals";

import type { Approval } from "../schemas/approval-schema";
import { useReviewHref } from "./use-review-href";

export type Rejecting = { item: Approval; trigger: HTMLElement };

export function useRejectOpener() {
  const [rejecting, setRejecting] = useState<Rejecting | null>(null);
  const hrefOf = useReviewHref();
  const router = useRouter();
  const open = (item: Approval, trigger: HTMLElement) => {
    if (isRejectSubject(item.subject_type))
      return setRejecting({ item, trigger });
    const href = hrefOf(item);
    if (href) router.push(href);
  };
  return { rejecting, open, done: () => setRejecting(null) };
}
// Opens O7 for a card's Reject; a type O7 has no reasons for yet (V1 packs and tickets) is rejected on its own page instead.
