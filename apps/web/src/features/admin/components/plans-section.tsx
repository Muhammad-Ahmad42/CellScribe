"use client";

import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { SectionBoundary } from "@/components/feedback/section-boundary";

type PlansSectionProps = {
  title: string;
  access: AccessWords;
  children: ReactNode;
};

export function PlansSection({ title, access, children }: PlansSectionProps) {
  return (
    <SectionBoundary
      title={title}
      description={access.cause.server}
      retryLabel={access.retry}
      referenceTemplate={access.reference}
    >
      {children}
    </SectionBoundary>
  );
}
// One J18 card behind its SectionBoundary (J18 §8): a rendering failure shows that card's error and Retry, the others stay.
