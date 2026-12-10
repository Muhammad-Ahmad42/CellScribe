"use client";

import type { LiveEventType } from "@/lib/realtime";
import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { createProposalStore } from "../store/change-proposals-store";

const EVENTS: readonly LiveEventType[] = ["approval.decided", "reset"];

export function useChangeProposal(workspaceId: string, proposalId: string) {
  const key = `changes.proposal:${proposalId}`;
  const create = () => createProposalStore(workspaceId, proposalId);
  const store = useScopedStore(key, create);
  const read = useRead({ key, events: EVENTS, create });
  return { ...read, store };
}
// D14's read (D14 §9): its own store, refreshed when a decision is reported or the stream resets.
