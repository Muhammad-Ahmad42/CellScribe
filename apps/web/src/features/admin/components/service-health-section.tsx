"use client";

import { useId } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { fillTemplate, zoneOffset } from "@/lib/format";
import type { ReadView } from "@/lib/reads";

import { type Clock, clockText } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { ServiceHealth } from "../schemas/service-health-schema";
import { ServiceHealthCards } from "./service-health-cards";
import { ServiceHealthCardsSkeleton } from "./service-health-cards-skeleton";
import { ServiceHealthHeading } from "./service-health-heading";
import { ServiceHealthTrendCard } from "./service-health-trend-card";

type ServiceHealthSectionProps = {
  workspaceId: string;
  read: ReadView<ServiceHealth>;
  clock: Clock;
  words: ServiceHealthWords;
  access: PartErrorWords;
};

export function ServiceHealthSection(props: ServiceHealthSectionProps) {
  const { workspaceId, read, clock, words, access } = props;
  const headingId = useId();
  const { resource, retry } = read;
  const health = resource.data;
  const hint = health
    ? fillTemplate(words.health.hint, {
        time: clockText(health.generated_at, clock),
        zone: clock.zone,
        offset: zoneOffset(clock.zone, clock.now),
      })
    : null;
  const failed = resource.status === "error" && !health;
  const parts = { workspaceId, words, access, onRetry: retry };
  return (
    <section
      aria-labelledby={headingId}
      aria-busy={!health && !failed ? true : undefined}
      className="flex flex-col gap-4"
    >
      <ServiceHealthHeading
        id={headingId}
        heading={words.health.heading}
        hint={hint}
        refresh={words.health.refresh}
        busy={!health && !failed}
        onRefresh={retry}
      />
      {failed ? (
        <PartError
          title={words.health.errorTitle}
          error={resource.error}
          access={access}
          onRetry={retry}
        />
      ) : health ? (
        <>
          <ServiceHealthCards {...parts} clock={clock} health={health} />
          <ServiceHealthTrendCard {...parts} health={health} />
        </>
      ) : (
        <ServiceHealthCardsSkeleton />
      )}
    </section>
  );
}
// J21's Health section (J21 §4): the heading row, then the four cards and data health, their skeleton, or the read's error.
