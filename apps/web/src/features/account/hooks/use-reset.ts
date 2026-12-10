"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { useScopedStore } from "@/lib/store";

import { createResetStore, RESET_KEY } from "../store/reset-store";
import { useEnterApp } from "./use-enter-app";

export function useReset(token: string) {
  const store = useScopedStore(RESET_KEY, createResetStore);
  const state = useStore(store, (current) => current);
  const enter = useEnterApp();
  useEffect(() => {
    void store.getState().check(token);
  }, [store, token]);
  return {
    ...state,
    retry: () => state.check(token),
    async save(password: string) {
      if (await state.save(token, password)) enter("passwordSaved");
    },
  };
}
// A5's controls (A5 §7): the link checked for the token, and a saved password signing the person in with the toast on the start page.
