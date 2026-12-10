"use client";

import { useEffect, useRef } from "react";

import { fillTemplate } from "@/lib/format";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { ComplianceWords } from "../lib/compliance-words";
import type { CompliancePack } from "../schemas/compliance-pack-schema";
import { createPackStore, packStoreKey } from "../store/compliance-pack-store";

const EVENTS = [
  "approval.requested",
  "approval.decided",
  "report.ready",
  "report.sent",
  "reset",
] as const;

function decisionLine(
  before: CompliancePack | null,
  after: CompliancePack | null,
  words: ComplianceWords,
): string | null {
  const name = after?.approval?.decided_by?.name;
  if (!name || before?.state !== "waiting") return null;
  if (after.state === "sent")
    return fillTemplate(words.announce.decidedBy, { name });
  if (after.state === "rejected")
    return fillTemplate(words.announce.rejectedBy, { name });
  return null;
}

export function useCompliancePack(
  workspaceId: string,
  packId: string,
  words: ComplianceWords,
  announce: (message: string) => void,
) {
  const store = useScopedStore(packStoreKey(workspaceId, packId), () =>
    createPackStore(workspaceId, packId),
  );
  const own = useRef(false);
  useEffect(() => {
    const state = store.getState();
    void (state.resource.status === "idle" ? state.load() : state.refresh());
  }, [store]);
  useLiveEvent(EVENTS, (event) => {
    const pack = store.getState().resource.data;
    const ours =
      event.resource_id === packId || event.resource_id === pack?.approval?.id;
    if (event.type !== "reset" && !ours) return;
    void store
      .getState()
      .refresh()
      .then(() => {
        const line = decisionLine(pack, store.getState().resource.data, words);
        if (line && !own.current) announce(line);
        own.current = false;
      });
  });
  const resource = useShallowStore(store, (state) => state.resource);
  const markOwn = () => {
    own.current = true;
  };
  return {
    store,
    resource,
    markOwn,
    retry: () => void store.getState().refresh(),
  };
}
// Reads one pack for G3 from its store, read again on its own approval and report events; someone else's decision is announced once.
