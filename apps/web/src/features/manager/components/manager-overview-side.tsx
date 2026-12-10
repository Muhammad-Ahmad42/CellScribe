"use client";

import type { ReactNode } from "react";

import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { useAccess } from "@/lib/session";

import { DECIDE_CAPABILITIES } from "../lib/decide-capabilities";
import type { ManagerOverviewWords } from "../lib/manager-overview-words";

type SideProps = { words: ManagerOverviewWords; children: ReactNode };

export function ManagerOverviewSide({ words, children }: SideProps) {
  const decides = useAccess({ capability: { anyOf: DECIDE_CAPABILITIES } });
  return (
    <aside className="flex min-w-0 grow basis-split-side flex-col gap-4 max-wide:basis-full">
      {decides ? null : (
        <ViewOnlyBanner lead={words.viewOnly.lead}>
          {words.viewOnly.body}
        </ViewOnlyBanner>
      )}
      {children}
    </aside>
  );
}
// H1's side column (H1 §4): the view-only banner above the approvals card for a person who can approve nothing.
