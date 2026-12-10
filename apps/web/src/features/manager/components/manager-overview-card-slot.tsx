"use client";

import type { ReactNode } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { SectionBoundary } from "@/components/feedback/section-boundary";

import type { ManagerOverviewWords } from "../lib/manager-overview-words";

type CardSlotProps = {
  words: ManagerOverviewWords;
  access: PartErrorWords;
  children: ReactNode;
};

export function ManagerOverviewCardSlot({
  words,
  access,
  children,
}: CardSlotProps) {
  return (
    <li className="flex *:grow">
      <SectionBoundary
        title={words.health.error}
        description={access.cause.server}
        retryLabel={access.retry}
        referenceTemplate={access.reference}
      >
        {children}
      </SectionBoundary>
    </li>
  );
}
// One list item of H1's health cards, with a boundary so a card that fails to render fails alone (0010 · R3).
