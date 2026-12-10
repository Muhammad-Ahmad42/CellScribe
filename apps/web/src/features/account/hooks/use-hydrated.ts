"use client";

import { useSyncExternalStore } from "react";

const never = () => () => undefined;

export function useHydrated(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}
// Whether this part runs in the browser with its handlers attached: false in the server's HTML and while hydrating, then true.
