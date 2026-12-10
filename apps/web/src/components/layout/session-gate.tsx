"use client";

import { type ReactNode, useEffect } from "react";

import { hrefFor, replaceDocument } from "@/lib/navigation";
import { useSessionStatus } from "@/lib/session";

export function SessionGate({ children }: { children: ReactNode }) {
  const { status, reason } = useSessionStatus();
  const signedOut = status === "expired" && reason === "signed_out";
  useEffect(() => {
    if (signedOut) replaceDocument(hrefFor("auth.signIn"));
  }, [signedOut]);
  return children;
}
// The signed-in pages' gate (06 §5): signing out opens A1 by a full page load, dropping the router cache; O14 sends the rest to A6.
