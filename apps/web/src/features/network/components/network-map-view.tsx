"use client";

import { useMemo } from "react";

import type { AccessWords } from "@/components/feedback/access-words";

import type { NetworkHealthScreen } from "../hooks/use-network-health-screen";
import { healthStateKind, sceneOf } from "../lib/network-health-view";
import type { NetworkHealthWords } from "../lib/network-health-words";
import type { MapTiles } from "../schemas/network-health-schema";
import { HeatmapState } from "./heatmap-state";
import { NetworkMapCard } from "./network-map-card";
import { SiteList } from "./site-list";

type NetworkMapViewProps = {
  workspaceId: string;
  screen: NetworkHealthScreen;
  words: NetworkHealthWords;
  access: AccessWords;
};

const LOCAL: MapTiles = { style: null, webgl: true };

export function NetworkMapView(props: NetworkMapViewProps) {
  const { workspaceId, screen, words, access } = props;
  const { query, sites, siteList, tiles, selection } = screen;
  const rows = siteList?.rows;
  const scene = useMemo(() => sceneOf(rows ?? [], words), [rows, words]);
  const failed = sites.resource.status === "error";
  const kind =
    siteList && !failed
      ? healthStateKind(
          {
            from: siteList.day,
            rows: siteList.rows,
            ignored_filters: siteList.ignored_filters,
          },
          { group: query.group, noGroups: screen.noGroups },
        )
      : null;
  if (kind && kind !== "noGroups") {
    return (
      <HeatmapState
        {...{ workspaceId, kind, words }}
        onShowAll={() => query.chooseGroup(null)}
        onClear={query.clearFilters}
      />
    );
  }
  const found = tiles.resource.status === "error" ? LOCAL : tiles.resource.data;
  return (
    <div className="flex flex-wrap items-start gap-page-region">
      <NetworkMapCard
        {...{ scene, words }}
        selectedId={selection.selectedId}
        tiles={found}
        day={siteList?.day ?? null}
        siteCount={siteList?.total ?? 0}
        group={siteList?.group?.name ?? null}
        onSelect={selection.pickSector}
        onFailure={screen.mapFailed}
      />
      <SiteList
        {...{ workspaceId, screen, words, access }}
        className="grow basis-detail-side wide:max-w-detail-side-wide"
      />
    </div>
  );
}
// D6's map view (D6 §4): the map card and the sites list side by side, wrapping at 1024 and on phones; the empty cards in their place.
