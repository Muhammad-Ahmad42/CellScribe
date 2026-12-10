"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useState } from "react";

import { useZoneClock } from "@/lib/reads";

import type { NetworkHealthWords } from "../lib/network-health-words";
import { useHealthAnnouncement } from "./use-health-announcement";
import { useHealthMoreAnnounce } from "./use-health-more-announce";
import {
  useHealthGroups,
  useHealthTiles,
  useHeatmap,
  useSites,
} from "./use-network-health";
import { useMapFailure } from "./use-map-failure";
import { useNetworkHealthQuery } from "./use-network-health-query";
import { useSiteSelection, viewSaid } from "./use-site-selection";

function useHeld<T>(value: T | null): T | null {
  const [held, setHeld] = useState<T | null>(null);
  if (value && value !== held) setHeld(value);
  return value ?? held;
}

export function useNetworkHealthScreen(
  workspaceId: string,
  words: NetworkHealthWords,
) {
  const query = useNetworkHealthQuery();
  const onMap = query.view === "map";
  const heatmap = useHeatmap(workspaceId, query.filters, !onMap);
  const sites = useSites(workspaceId, query.sites, onMap);
  const groups = useHealthGroups(workspaceId);
  const tiles = useHealthTiles(workspaceId, onMap);
  const { zone } = useZoneClock(workspaceId);
  const list = useHeld(heatmap.resource.data);
  const siteList = useHeld(sites.resource.data);
  const key = query.group ?? "all";
  const announce = useHealthAnnouncement(heatmap.resource.data, key, words);
  useHealthMoreAnnounce(sites.more, words, announce.say);
  const selection = useSiteSelection(siteList?.rows ?? [], words, announce.say);
  const [, setIssue] = useQueryState("issue", parseAsString);
  const chooseView = (next: string) => {
    query.chooseView(next);
    announce.say(viewSaid(words, next));
  };
  const mapFailed = useMapFailure(query.chooseView, announce.say, words);
  return {
    mapFailed,
    ...{ query, heatmap, sites, groups, tiles, zone, list, siteList },
    ...{ selection, chooseView, heard: announce.heard },
    marks: onMap ? siteList : list,
    noGroups: groups.resource.data?.data.length === 0,
    day: (onMap ? siteList?.day : list?.to) ?? null,
    previewIssue: (id: string) => void setIssue(id, { history: "push" }),
  };
}

export type NetworkHealthScreen = ReturnType<typeof useNetworkHealthScreen>;
// D6's screen state (D6 §6, §7): the address, the heatmap or the sites for the view shown, the groups, the tiles and the polite line.
