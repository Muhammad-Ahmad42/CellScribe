"use client";

import { useEffect } from "react";

import { useMe, useSessionStatus } from "@/lib/session";

import { dropAllDrafts, dropOthersDrafts } from "./draft-storage";

const KEPT_THROUGH = new Set(["idle", "limit", "lost"]);

export function useDraftsCleared() {
  const user = useMe()?.user.id ?? null;
  const { status, reason } = useSessionStatus();
  const signedOut =
    status === "expired" && !(reason && KEPT_THROUGH.has(reason));
  useEffect(() => {
    if (signedOut) dropAllDrafts();
  }, [signedOut]);
  useEffect(() => {
    if (user) dropOthersDrafts(user);
  }, [user]);
}
// Clears drafts when the person signs out and another user's when one signs in (0009 C14); a session that ends by itself keeps them.
