"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { SectionBoundary } from "@/components/feedback/section-boundary";

import type { Clock } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { ServiceHealth } from "../schemas/service-health-schema";
import { healthCardSpecs } from "./service-health-card-specs";
import { ServiceHealthCard } from "./service-health-card";

type ServiceHealthCardsProps = {
  workspaceId: string;
  health: ServiceHealth;
  clock: Clock;
  words: ServiceHealthWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function ServiceHealthCards(props: ServiceHealthCardsProps) {
  const { access, onRetry } = props;
  return (
    <div className="grid grid-fit-summary-grid gap-4 *:flex *:*:grow *:flex-col">
      {healthCardSpecs(props).map((spec) => (
        <SectionBoundary
          key={spec.key}
          title={spec.error}
          description={access.cause.server}
          retryLabel={access.retry}
          referenceTemplate={access.reference}
        >
          <ServiceHealthCard
            title={spec.title}
            part={spec.part}
            pill={spec.pill}
            errorTitle={spec.error}
            access={access}
            onRetry={onRetry}
          >
            {spec.body}
          </ServiceHealthCard>
        </SectionBoundary>
      ))}
    </div>
  );
}
// J21's four health cards in D1's grid (J21 §4.1), each failing alone through its SectionBoundary or its part's own error.
