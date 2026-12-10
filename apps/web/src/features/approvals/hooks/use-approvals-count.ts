"use client";

import { type CountView, useCount } from "@/lib/counts";

import { approvalsCountSource } from "../store/approvals-count-store";

export function useApprovalsCount(enabled = true): CountView {
  return useCount(approvalsCountSource, enabled);
}
// Reads the approvals waiting for the person: loads once per workspace frame when enabled, refreshes on approval events.
