"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "zustand";

import { START_PATH } from "@/lib/navigation";
import { type SessionEndReason, useSessionStatus } from "@/lib/session";
import { useScopedStore } from "@/lib/store";

import { signInHref } from "../lib/sign-in-href";
import { createExpiredStore, EXPIRED_KEY } from "../store/expired-store";

export type ExpiredReason = "idle" | "limit" | "lost";

const REASONS: readonly SessionEndReason[] = ["idle", "limit"];

export const reasonOf = (reason: SessionEndReason | null): ExpiredReason =>
  reason && REASONS.includes(reason) ? (reason as ExpiredReason) : "lost";

export function useSessionExpired(returnTo: string | null) {
  const { status, reason } = useSessionStatus();
  const store = useScopedStore(EXPIRED_KEY, createExpiredStore);
  const start = useStore(store, (state) => state.status);
  const traceId = useStore(store, (state) => state.traceId);
  const router = useRouter();
  const ended = status === "expired" || status === "error";
  useEffect(() => {
    if (status === "ready") router.replace(returnTo ?? START_PATH);
  }, [status, returnTo, router]);
  return {
    shown: ended,
    reason: reasonOf(reason),
    start,
    traceId,
    async signInAgain() {
      if (await store.getState().start()) {
        router.push(signInHref(returnTo ?? undefined));
      }
    },
  };
}
// A6's controls (A6 §3, §6, §7): why the session ended, a valid session sent on to returnTo, and Sign in again opening A1 with it.
