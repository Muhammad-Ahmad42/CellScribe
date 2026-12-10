"use client";

import { useRead } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { createVerificationStore } from "../store/change-detail-store";
import { VERIFICATION_EVENTS } from "./use-change";

export function useVerification(
  workspaceId: string,
  verificationId: string | null,
) {
  const id = verificationId ?? "none";
  const key = `changes.verification:${id}`;
  const create = () => createVerificationStore(workspaceId, id);
  const store = useScopedStore(key, create);
  const enabled = verificationId !== null;
  const read = useRead({ key, events: VERIFICATION_EVENTS, create }, enabled);
  return { ...read, store, enabled };
}
// D10's verdict read (D10 §6): one verification by ID, the latest or the address's earlier one, with its version for If-Match.
