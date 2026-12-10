"use client";

import { useMemo, useState } from "react";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import { checkToast } from "../lib/audit-check-toast";
import type { AuditWords } from "../lib/audit-words";
import type { AuditChain } from "../schemas/audit-schema";
import { auditChainSource, verifyAuditChain } from "../store/audit-chain-store";

export type CheckArrival = "unbroken" | "broken" | null;

type Seen = { running: boolean; arrived: CheckArrival };

function useArrival(chain: AuditChain | null): CheckArrival {
  const [seen, setSeen] = useState<Seen>({ running: false, arrived: null });
  const running = chain?.check_running ?? false;
  if (chain && running !== seen.running) {
    const ended = seen.running && !running && !chain.last_failure;
    const arrived = ended ? (chain.last_check?.result ?? null) : null;
    setSeen({ running, arrived });
  }
  return seen.arrived;
}

export function useAuditChain(workspaceId: string, words: AuditWords) {
  const source = useMemo(() => auditChainSource(workspaceId), [workspaceId]);
  const read = useRead(source);
  const store = useScopedStore(source.key, source.create);
  const { show } = useToast();
  const [pending, setPending] = useState(false);
  const chain = read.resource.data;
  const arrived = useArrival(chain);
  const check = async () => {
    setPending(true);
    const outcome = await verifyAuditChain(store, workspaceId);
    setPending(false);
    if (!outcome.ok) show(checkToast(outcome.error, words, check));
  };
  const running = pending || (chain?.check_running ?? false);
  return { read, chain, running, arrived, check: () => void check() };
}

export type AuditChainView = ReturnType<typeof useAuditChain>;
// J14's chain card: its read, the check sent with its key and its refusals as toasts, and whether a result arrived while the page was open.
