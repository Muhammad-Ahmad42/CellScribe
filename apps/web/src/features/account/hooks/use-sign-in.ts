"use client";

import { useRouter } from "next/navigation";
import { useStore } from "zustand";

import { replaceDocument } from "@/lib/navigation";
import type { SignInCredentials } from "@/lib/session";
import { useScopedStore } from "@/lib/store";

import {
  hrefOfNext,
  type SignInNext,
  type SignInStatus,
  type SignInVia,
} from "../lib/sign-in-next";
import { createSignInStore, SIGN_IN_KEY } from "../store/sign-in-store";

export interface SignInControls {
  status: SignInStatus;
  via: SignInVia | null;
  signIn(credentials: SignInCredentials): Promise<SignInStatus>;
  signInWithCompany(): Promise<void>;
}

function returnToParam(): string | null {
  return new URLSearchParams(window.location.search).get("returnTo");
}

export function useSignIn(): SignInControls {
  const store = useScopedStore(SIGN_IN_KEY, createSignInStore);
  const status = useStore(store, (state) => state.status);
  const via = useStore(store, (state) => state.via);
  const router = useRouter();
  const follow = (next: SignInNext | null) => {
    if (!next) return;
    const href = hrefOfNext(next, returnToParam());
    if (next.to === "app") replaceDocument(href);
    else router.push(href);
  };
  return {
    status,
    via,
    async signIn(credentials) {
      follow(await store.getState().signIn(credentials));
      return store.getState().status;
    },
    async signInWithCompany() {
      follow(await store.getState().signInWithCompany());
    },
  };
}
// A1's sign-in through its store: the status for the card, then the next page; the app by a full load, A3 and A7 inside (auth).
