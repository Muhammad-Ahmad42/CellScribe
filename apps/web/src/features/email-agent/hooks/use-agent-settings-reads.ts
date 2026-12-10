"use client";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import {
  agentSettingsSource,
  fileRulesSource,
} from "../store/agent-settings-store";
import { approversSource, candidatesSource } from "../store/approvers-store";
import { senderAllowlistSource } from "../store/sender-allowlist-store";

export function useAgentSettings(workspaceId: string) {
  const source = agentSettingsSource(workspaceId);
  const view = useRead(source);
  return { ...view, store: useScopedStore(source.key, source.create) };
}

export function useApprovers(workspaceId: string) {
  const source = approversSource(workspaceId);
  const view = useRead(source);
  return { ...view, store: useScopedStore(source.key, source.create) };
}

export function useApproverCandidates(workspaceId: string, subject: string) {
  return useRead(candidatesSource(workspaceId, subject)).resource.data ?? [];
}

export function useFileRules(workspaceId: string) {
  const source = fileRulesSource(workspaceId);
  const view = useRead(source);
  return { ...view, store: useScopedStore(source.key, source.create) };
}

export function useSenderAllowlistRead(workspaceId: string) {
  const source = senderAllowlistSource(workspaceId);
  const view = useRead(source);
  return { ...view, store: useScopedStore(source.key, source.create) };
}
// J10's reads (J10 §6): each part's store opened once per visit, refreshed on reset, with the store its writes go through.
