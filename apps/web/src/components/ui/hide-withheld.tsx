"use client";

import { createContext, type ReactNode, useContext } from "react";

const HideWithheldContext = createContext(false);

type HideWithheldProps = { when: boolean; children: ReactNode };

export function HideWithheld({ when, children }: HideWithheldProps) {
  return <HideWithheldContext value={when}>{children}</HideWithheldContext>;
}

export function useHidesWithheld() {
  return useContext(HideWithheldContext);
}
// Rows under a "View only" line leave out the buttons the role may not use: wrap the list, and ActionButton draws nothing there.
