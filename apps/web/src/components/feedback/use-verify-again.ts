"use client";

import { usePathname, useRouter } from "next/navigation";

import { hrefFor } from "@/lib/navigation";

export function useVerifyAgain(before?: () => void) {
  const router = useRouter();
  const path = usePathname() ?? "/";
  return () => {
    before?.();
    router.push(hrefFor("auth.signIn", {}, { returnTo: path }));
  };
}
// "Verify again" (ADR 0010): keeps what the caller holds, then goes to sign-in with the current path to come back to.
