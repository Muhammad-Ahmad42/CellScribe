"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { hrefFor } from "@/lib/navigation";
import { useSignOutFlow } from "@/lib/sign-out";

import { signInHref } from "../lib/sign-in-href";
import type { InvitationState } from "../store/invitation-store";
import { useEnterApp } from "./use-enter-app";

export function useInvitationMoves(token: string, state: InvitationState) {
  const router = useRouter();
  const enter = useEnterApp();
  const here = () =>
    hrefFor("auth.acceptInvitation", { invitationToken: token });
  const signOut = useSignOutFlow(here());
  const [signOutFailed, setSignOutFailed] = useState(false);
  const toVerify = () => router.push(hrefFor("auth.verifyEmail"));
  return {
    signingOut: signOut.busy,
    signOutFailed,
    async createAccount(values: { name: string; password: string }) {
      if ((await state.createAccount({ token, ...values })) === "verify") {
        toVerify();
      }
    },
    async join() {
      const next = await state.join(token);
      if (next?.to === "verify") toVerify();
      if (next?.to === "app") enter("joined", next.workspaceId ?? undefined);
    },
    async signInToJoin(email: string) {
      await state.beginSignIn(email);
      router.push(signInHref(here()));
    },
    async signOutAndContinue() {
      setSignOutFailed(false);
      setSignOutFailed((await signOut.run()) === "failed");
    },
  };
}
// A2's moves (A2 §7): from each action to the next page: A3, the start page with its toast, A1 and back, or this page signed out.
