"use client";

import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";

import { useNetworkHealthScreen } from "../hooks/use-network-health-screen";
import type { NetworkHealthWords } from "../lib/network-health-words";
import { HeatmapCard } from "./heatmap-card";
import { NetworkHealthBanners } from "./network-health-banners";
import {
  type FiltersSlot,
  NetworkHealthControls,
} from "./network-health-controls";
import { NetworkHealthHeader } from "./network-health-header";
import { NetworkMapView } from "./network-map-view";

export type NetworkHealthPageProps = {
  workspaceId: string;
  words: NetworkHealthWords;
  access: AccessWords;
  renderFilters: (slot: FiltersSlot) => ReactNode;
};

export function NetworkHealthPage(props: NetworkHealthPageProps) {
  const { workspaceId, words, access, renderFilters } = props;
  const screen = useNetworkHealthScreen(workspaceId, words);
  const { query, zone, day, marks } = screen;
  const onMap = query.view === "map";
  const { error } = (onMap ? screen.sites : screen.heatmap).resource;
  if (showsInPlace(error)) {
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  const body = { workspaceId, screen, words, access };
  return (
    <>
      <NetworkHealthHeader
        {...{ workspaceId, day, zone, words }}
        loaded={marks !== null || error !== null}
        group={query.group}
      />
      <NetworkHealthControls {...{ screen, words, renderFilters }} />
      <NetworkHealthBanners {...{ workspaceId, marks, day, zone, words }} />
      {onMap ? <NetworkMapView {...body} /> : <HeatmapCard {...body} />}
      <p role="status" className="sr-only">
        {screen.heard}
      </p>
    </>
  );
}
// D6 Network health (D6 §4): header, controls, banners, then the heatmap or the map with its list; A8 or A9 in place on 403 or 404.
