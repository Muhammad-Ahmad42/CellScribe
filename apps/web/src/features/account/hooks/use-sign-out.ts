"use client";

import { useSignOutFlow } from "@/lib/sign-out";
import { useToast } from "@/lib/toasts";

export interface SignOutWords {
  signOutFailed: string;
  retry: string;
}

export function useSignOut(words: SignOutWords) {
  const { busy, run } = useSignOutFlow();
  const { show } = useToast();
  const signOut = async () => {
    if ((await run()) !== "failed") return;
    show({
      tone: "alert",
      message: words.signOutFailed,
      action: { label: words.retry, onAct: () => void signOut() },
    });
  };
  return { busy, signOut };
}
// O2's sign-out (O2 §7): busy while it runs; a failure keeps the page and offers Retry in a toast.
