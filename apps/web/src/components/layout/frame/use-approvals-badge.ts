"use client";

import { displayCount, fillCount } from "@/lib/counts";
import { useFrameCount } from "@/lib/frame";

import type { FrameWords } from "./frame-words";

export interface ApprovalsBadge {
  count?: string;
  countLabel?: string;
  failed: boolean;
}

export const FAILED_COUNT = "–";

export function useApprovalsBadge(words: FrameWords): ApprovalsBadge {
  const view = useFrameCount("approvals");
  const counts = words.counts.approvals;
  if (view.kind === "error") {
    return {
      count: FAILED_COUNT,
      countLabel: counts.notLoaded,
      failed: true,
    };
  }
  if (view.kind !== "some") return { failed: false };
  return {
    count: displayCount(view.count),
    countLabel: fillCount(counts.waiting, view.count),
    failed: false,
  };
}
// The Approvals item's count from the frame (C1 §8): hidden at 0 and while loading, "99+" above 99, "–" with its reason when it failed.
