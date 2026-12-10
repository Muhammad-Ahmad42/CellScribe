"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";

import type { NetworkHealthScreen } from "../hooks/use-network-health-screen";
import { useGroupFocus } from "../hooks/use-group-focus";
import { healthStateKind } from "../lib/network-health-view";
import type { NetworkHealthWords } from "../lib/network-health-words";
import { HeatmapBody } from "./heatmap-body";
import { HeatmapHead } from "./heatmap-head";
import { HeatmapSkeleton } from "./heatmap-skeleton";
import { HeatmapState } from "./heatmap-state";

type HeatmapCardProps = {
  workspaceId: string;
  screen: NetworkHealthScreen;
  words: NetworkHealthWords;
  access: AccessWords;
};

export function HeatmapCard(props: HeatmapCardProps) {
  const { workspaceId, screen, words, access } = props;
  const { query, heatmap, list } = screen;
  const titleId = useId();
  const { resource } = heatmap;
  const group = list?.group ?? null;
  const loaded = Boolean(list) && resource.status !== "loading";
  const titleRef = useGroupFocus(group?.id ?? null, loaded);
  if (resource.status === "error") {
    return (
      <PartError
        title={words.states.error.heatmap}
        error={resource.error}
        access={access}
        onRetry={heatmap.retry}
      />
    );
  }
  const kind = list
    ? healthStateKind(list, { group: query.group, noGroups: screen.noGroups })
    : null;
  if (kind) {
    return (
      <HeatmapState
        {...{ workspaceId, kind, words }}
        onShowAll={() => query.chooseGroup(null)}
        onClear={query.clearFilters}
      />
    );
  }
  return (
    <Card asChild padding="compact" className="pt-card-head-start pb-4">
      <section
        aria-labelledby={titleId}
        aria-busy={resource.status === "loading" || undefined}
        className="flex flex-col gap-3"
      >
        <HeatmapHead
          {...{ titleId, titleRef, words }}
          group={group?.name ?? null}
          onShowAll={() => query.chooseGroup(null)}
        />
        {list ? (
          <HeatmapBody
            {...{ workspaceId, list, words }}
            table={query.view === "table"}
            more={heatmap.more}
            onPickGroup={query.chooseGroup}
            onMore={heatmap.showMore}
          />
        ) : (
          <HeatmapSkeleton />
        )}
      </section>
    </Card>
  );
}
// D6's heatmap card (D6 §4, §8): its head, the grid or the table in its footer's company, and the card's other states in its place.
