"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { hrefFor } from "@/lib/navigation";
import { useZoneClock } from "@/lib/reads";

import { lacksHistory } from "../lib/forecast-text";
import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import { type ForecastList, forecastListKey } from "../store/forecasts-store";
import { useForecastAnnouncement } from "./use-forecast-announcement";
import { useForecastQuery } from "./use-forecast-query";
import { useForecastSelection } from "./use-forecast-selection";
import { useForecastGroups, useForecasts } from "./use-forecasts";

function useHeld(list: ForecastList | null): ForecastList | null {
  const [held, setHeld] = useState<ForecastList | null>(null);
  if (list && list !== held) setHeld(list);
  return list ?? held;
}

export function useForecastsScreen(workspaceId: string, words: ForecastWords) {
  const router = useRouter();
  const query = useForecastQuery();
  const forecasts = useForecasts(workspaceId, query.filters);
  const groups = useForecastGroups(workspaceId);
  const { zone } = useZoneClock(workspaceId);
  const { resource } = forecasts;
  const list = useHeld(resource.data);
  const known = groups.resource.data?.data.find((g) => g.id === query.group);
  const groupName = query.group
    ? (known?.name ?? list?.group?.name ?? null)
    : null;
  const key = forecastListKey(workspaceId, query.group);
  const spoken = groupName ?? words.allGroups;
  const announce = useForecastAnnouncement(resource.data, key, spoken, words);
  const rows = list?.rows ?? null;
  const selection = useForecastSelection(rows, query, words, announce.say);
  const showsCard =
    resource.status !== "error" &&
    Boolean(rows?.length) &&
    !lacksHistory(rows ?? []);
  const openCell = useCallback(
    (row: Forecast) => {
      const cellId = String(row.cell.id);
      router.push(
        hrefFor("network.cell", { workspaceId, cellId }, { tab: "capacity" }),
      );
    },
    [router, workspaceId],
  );
  return {
    ...{ query, forecasts, groups, zone, list, groupName },
    ...{ heard: announce.heard, selection, showsCard, openCell },
  };
}

export type ForecastsScreen = ReturnType<typeof useForecastsScreen>;
// D8's screen state (D8 §6, §7): the address, the forecast, the groups, the chosen cell, the polite line and "Open cell page".
