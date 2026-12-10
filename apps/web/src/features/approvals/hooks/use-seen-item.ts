"use client";

import { useState } from "react";

import { IDLE_REJECT, type RejectStatus } from "@/lib/approvals";

import type { Approval } from "../schemas/approval-schema";
import { itemIn } from "../store/approval-actions";
import type { ApprovalListStore } from "../store/approvals-store";

export function useSeenItem(list: ApprovalListStore, opened: Approval) {
  const [seen, setSeen] = useState(opened);
  const [status, setStatus] = useState<RejectStatus>(IDLE_REJECT);
  const current = () => itemIn(list, opened.id) ?? seen;
  const showStatus = (next: RejectStatus) => {
    if (next.kind === "changed") setSeen(current());
    setStatus(next);
  };
  const wasSeen = (item: Approval) => item.content_hash === seen.content_hash;
  return { current, wasSeen, status, showStatus };
}
// O7's item read from its list each time, whether the person saw that version, and the dialog's status: "changed" shows the latest (O7 §8).
