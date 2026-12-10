"use client";

import { useMemo } from "react";

import { useRead } from "@/lib/reads";

import { auditEventSource } from "../store/audit-chain-store";

export function useAuditEvent(workspaceId: string, seq: number | null) {
  const source = useMemo(
    () => auditEventSource(workspaceId, seq ?? 0),
    [workspaceId, seq],
  );
  return useRead(source, seq !== null);
}
// One event in full for J14's drawer (J14 §4.3), read only while it is open; its prompt and output stay in this entry alone (P83).
