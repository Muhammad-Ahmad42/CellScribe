"use client";

import { firstAllowed, useNavigationAccess } from "@/lib/navigation";
import { useSessionScope } from "@/lib/session";

import type { FrameCountName } from "./frame-counts";
import { useForeignPage } from "./use-foreign-page";

export function useCountWanted(name: FrameCountName): boolean {
  const scope = useSessionScope();
  const access = useNavigationAccess();
  const foreign = useForeignPage();
  if (!scope || !("workspaceId" in scope) || !access.member) return false;
  if (foreign) return false;
  return name === "unread" || firstAllowed("approvals", access) !== null;
}
// Whether the frame shows a count here (C1 §6): none outside a membership or on another workspace's address, approvals with its item.
