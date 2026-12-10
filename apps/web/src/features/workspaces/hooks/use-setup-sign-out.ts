"use client";

import { useState } from "react";

import { useSignOutFlow } from "@/lib/sign-out";

export function useSetupSignOut() {
  const { busy, run } = useSignOutFlow();
  const [failed, setFailed] = useState(false);
  const signOut = async () => {
    setFailed(false);
    setFailed((await run()) === "failed");
  };
  return { busy, failed, signOut };
}
// Sign out for B1 to B4 (B1 §7): the guard asks first, a failure keeps the page and sets the flag the card's banner shows.
