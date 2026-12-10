"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { useScopedStore } from "@/lib/store";

import {
  createInvitationStore,
  INVITATION_KEY,
} from "../store/invitation-store";
import { useInvitationMoves } from "./use-invitation-moves";

export function useInvitation(token: string) {
  const store = useScopedStore(INVITATION_KEY, createInvitationStore);
  const state = useStore(store, (current) => current);
  const moves = useInvitationMoves(token, state);
  useEffect(() => {
    void store.getState().load(token);
  }, [store, token]);
  return { ...state, ...moves, retry: () => state.load(token) };
}
// A2's controls (A2 §7): the store's state, loaded for the token, and the moves to the next page after each action.
