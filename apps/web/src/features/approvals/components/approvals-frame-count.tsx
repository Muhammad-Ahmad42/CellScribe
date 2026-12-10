"use client";

import { useCountRetry, useCountWanted, useFeedFrameCount } from "@/lib/frame";

import { useApprovalsCount } from "../hooks/use-approvals-count";
import { approvalsCountSource } from "../store/approvals-count-store";

export function ApprovalsFrameCount() {
  const view = useApprovalsCount(useCountWanted("approvals"));
  const retry = useCountRetry(approvalsCountSource);
  useFeedFrameCount("approvals", view, retry);
  return null;
}
// Fills the frame's approvals count (C1 §6), only while the Approvals item shows, fetched again after a failure on the next page.
