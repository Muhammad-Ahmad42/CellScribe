"use client";

import Link from "next/link";
import { useId } from "react";

import { Heatmap } from "@/components/data-viz/heatmap";
import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatShortDay } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { useNetworkHealth } from "../hooks/use-network";
import type { AnalysesWords } from "../lib/analyses-words";
import { heatmapLabel, heatmapRows, heatmapTable } from "../lib/heatmap-view";
import { NetworkHealthSkeleton } from "./network-health-skeleton";

export type NetworkHealthCardProps = {
  workspaceId: string;
  words: AnalysesWords["health"];
  access: AccessWords;
};

const FRAME =
  "grow basis-split-side max-wide:basis-full wide:not-only:max-w-split-side-wide";

export function NetworkHealthCard({
  workspaceId,
  words,
  access,
}: NetworkHealthCardProps) {
  const { resource, retry } = useNetworkHealth(workspaceId);
  const titleId = useId();
  if (resource.error?.kind === "permission") return null;
  if (resource.status === "error") {
    return (
      <PartError
        className={FRAME}
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={retry}
      />
    );
  }
  const health = resource.data;
  return (
    <Card
      asChild
      className={`${FRAME} pt-card-head-start pb-4`}
      padding="compact"
    >
      <section
        aria-labelledby={titleId}
        aria-busy={health ? undefined : true}
        className="flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="text-card-heading">
            {words.title}
          </h2>
          <Button asChild kind="tertiary" size="sm" className="-me-2">
            <Link
              href={hrefFor("network.health", { workspaceId }, { view: "map" })}
            >
              {words.openMap}
            </Link>
          </Button>
        </div>
        <p className="text-meta text-text-muted">{words.line}</p>
        {health ? (
          <Heatmap
            label={heatmapLabel(health, words)}
            rows={heatmapRows(health)}
            axis={{
              start: formatShortDay(health.from),
              end: formatShortDay(health.to),
            }}
            legend={{
              normal: words.normal,
              far: words.far,
              critical: words.critical,
              missing: words.noData,
            }}
            table={heatmapTable(health, words)}
          />
        ) : (
          <NetworkHealthSkeleton />
        )}
      </section>
    </Card>
  );
}
// D1's Network health card (V1): the groups-by-day Heatmap with "Open map" to D6, its skeleton and error; its chunk gates it.
