"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import type { usePlansPage } from "../hooks/use-plans-page";
import type { PlansWords } from "../lib/plans-words";
import { PlansSection } from "./plans-section";
import { UsageCard } from "./usage-card";

type PlansUsagePartProps = {
  page: ReturnType<typeof usePlansPage>;
  words: PlansWords;
  access: AccessWords;
};

export function PlansUsagePart({ page, words, access }: PlansUsagePartProps) {
  const { resource, retry } = page.usage;
  return (
    <PlansSection title={words.sectionError} access={access}>
      <UsageCard
        usage={resource.data}
        loading={resource.status !== "error"}
        error={resource.error}
        {...{ words, access }}
        onPeriod={page.choosePeriod}
        onRetry={retry}
      />
    </PlansSection>
  );
}
// J18's Usage card behind its boundary, fed by the page's usage read and its period choice.
