"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "zustand";

import { hrefFor, replaceDocument, safeReturnTo } from "@/lib/navigation";
import { useScopedStore } from "@/lib/store";

import { createVerifyStore, VERIFY_KEY } from "../store/verify-store";

export function useVerify(token: string | null) {
  const store = useScopedStore(VERIFY_KEY, createVerifyStore);
  const state = useStore(store, (current) => current);
  const router = useRouter();
  const start = () =>
    token ? store.getState().confirm(token) : store.getState().loadWaiting();
  useEffect(() => {
    void (token
      ? store.getState().confirm(token)
      : store.getState().loadWaiting());
  }, [store, token]);
  useEffect(() => {
    if (state.view.kind === "nothing") router.replace(hrefFor("auth.signIn"));
  }, [state.view.kind, router]);
  return {
    ...state,
    retry: () => void start(),
    proceed(waiting: boolean, returnTo: string | null) {
      if (waiting) replaceDocument(safeReturnTo(returnTo));
      else router.push(hrefFor("auth.signIn"));
    },
  };
}
// A3's controls (A3 §3, §7): the link checked or the waiting address loaded, nothing waiting opening A1, and Continue going on.
