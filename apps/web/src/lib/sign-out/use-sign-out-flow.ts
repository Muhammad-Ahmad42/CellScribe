"use client";

import { useRef, useState } from "react";

import { hrefFor, replaceDocument } from "@/lib/navigation";
import { useSessionActions } from "@/lib/session";
import { useConfirmLeave, useUnsavedState } from "@/lib/unsaved";

export type SignOutOutcome = "left" | "stayed" | "failed";

export function useSignOutFlow(target?: string) {
  const { signOut } = useSessionActions();
  const confirmLeave = useConfirmLeave();
  const resume = useUnsavedState((state) => state.resume);
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const leave = async (): Promise<SignOutOutcome> => {
    if (!(await confirmLeave("signOut"))) return "stayed";
    setBusy(true);
    try {
      await signOut();
    } catch {
      setBusy(false);
      resume();
      return "failed";
    }
    replaceDocument(target ?? hrefFor("auth.signIn"));
    return "left";
  };
  const run = async (): Promise<SignOutOutcome> => {
    if (running.current) return "stayed";
    running.current = true;
    const outcome = await leave();
    running.current = outcome === "left";
    return outcome;
  };
  return { busy, run };
}
// Signing out (O2 §7, O14, B1, A2), once: the guard first, then the session store, then A1 or a target by a full load; a failure stays.
