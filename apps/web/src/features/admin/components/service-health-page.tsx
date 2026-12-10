"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { BannerGround } from "@/components/feedback/banner-ground";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { InPlace } from "@/components/feedback/in-place";
import { StaleBanner } from "@/components/feedback/stale-banner";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { fillTemplate, formatClock } from "@/lib/format";

import { useHealthClock, useServiceHealth } from "../hooks/use-service-health";
import { usePausedAt } from "../hooks/use-paused-at";
import type { ServiceHealthWords } from "../lib/service-health-words";
import { ServiceHealthAlerts } from "./service-health-alerts";
import { ServiceHealthSection } from "./service-health-section";
import { SupportAccessCard } from "./support-access-card";

export type ServiceHealthPageProps = {
  workspaceId: string;
  words: ServiceHealthWords;
  access: AccessWords;
};

export function ServiceHealthPage(props: ServiceHealthPageProps) {
  const { workspaceId, words, access } = props;
  const read = useServiceHealth(workspaceId);
  const clock = useHealthClock(workspaceId);
  const pausedAt = usePausedAt();
  const { error, data } = read.resource;
  if (showsInPlace(error)) {
    return (
      <InPlace
        missing={error.kind === "not_found"}
        words={access}
        page={words.title}
        scope={{ workspaceId }}
        roles={error.requiredRoles}
      />
    );
  }
  const parts = access;
  return (
    <>
      <PageHeader title={words.title} description={words.line} />
      {pausedAt === null ? null : (
        <BannerGround>
          <StaleBanner
            lead={fillTemplate(words.health.pausedLead, {
              time: formatClock(pausedAt, clock.zone),
            })}
          >
            <span className="inline-flex flex-wrap items-center gap-2">
              {words.health.paused}
              <Button size="sm" onClick={read.retry}>
                {words.health.refresh}
              </Button>
            </span>
          </StaleBanner>
        </BannerGround>
      )}
      {data ? (
        <ServiceHealthAlerts
          {...{ workspaceId, clock, words }}
          alerts={data.alerts}
        />
      ) : null}
      <ServiceHealthSection
        {...{ workspaceId, read, clock, words }}
        access={parts}
      />
      <SupportAccessCard {...{ workspaceId, clock, words }} access={parts} />
    </>
  );
}
// J21 Service health and support (J21 §4): the header, the alert banners, the health cards and support access, or A8 in place.
