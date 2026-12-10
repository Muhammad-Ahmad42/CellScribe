"use client";

import { useAccess } from "@/lib/session";

import { DECIDE_CAPABILITIES } from "../lib/approval-types";

export function useCanDecide(): boolean {
  return useAccess({ capability: { anyOf: DECIDE_CAPABILITIES } });
}
// Whether the person holds any decide capability in the scope's workspace (E7 §8): without one, E7 shows its view-only banner.
