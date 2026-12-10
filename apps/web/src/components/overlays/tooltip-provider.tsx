"use client";

import { Tooltip as RadixTooltip } from "radix-ui";
import { createContext, type ReactNode } from "react";

export const SharedTooltips = createContext(false);

export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <SharedTooltips value>
      <RadixTooltip.Provider>{children}</RadixTooltip.Provider>
    </SharedTooltips>
  );
}
// One Radix Tooltip provider for the signed-in app (B43), so moving between icons shares the delay; tooltips outside it keep their own.
