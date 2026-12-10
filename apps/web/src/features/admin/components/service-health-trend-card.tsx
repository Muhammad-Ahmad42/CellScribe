"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { SectionBoundary } from "@/components/feedback/section-boundary";

import { trendPill } from "../lib/service-health-pills";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { ServiceHealth } from "../schemas/service-health-schema";
import { ServiceHealthCard } from "./service-health-card";
import { ServiceHealthTrend } from "./service-health-trend";

type ServiceHealthTrendCardProps = {
  workspaceId: string;
  health: ServiceHealth;
  words: ServiceHealthWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function ServiceHealthTrendCard(props: ServiceHealthTrendCardProps) {
  const { workspaceId, health, words, access, onRetry } = props;
  const part = health.data_health;
  return (
    <SectionBoundary
      title={words.trend.error}
      description={access.cause.server}
      retryLabel={access.retry}
      referenceTemplate={access.reference}
    >
      <ServiceHealthCard
        wide
        title={words.trend.title}
        part={part}
        pill={part.value ? trendPill(part.value, words.pills) : null}
        errorTitle={words.trend.error}
        access={access}
        onRetry={onRetry}
      >
        {part.value ? (
          <ServiceHealthTrend
            workspaceId={workspaceId}
            words={words}
            access={access}
            trend={part.value}
          />
        ) : null}
      </ServiceHealthCard>
    </SectionBoundary>
  );
}
// J21's Data health card at full width (J21 §4), failing alone through its SectionBoundary or its part's own error.
