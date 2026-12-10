"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";

import { useForecastsScreen } from "../hooks/use-forecasts-screen";
import type { ForecastWords } from "../lib/forecast-words";
import { ForecastBanners } from "./forecast-banners";
import { ForecastHeader } from "./forecast-header";
import { ForecastPanel } from "./forecast-panel";
import { ForecastTrendCard } from "./forecast-trend-card";
import { ForecastTrendSkeleton } from "./forecast-trend-skeleton";

export type ForecastsPageProps = {
  workspaceId: string;
  words: ForecastWords;
  access: AccessWords;
};

export function ForecastsPage({
  workspaceId,
  words,
  access,
}: ForecastsPageProps) {
  const screen = useForecastsScreen(workspaceId, words);
  const { forecasts, list, zone, selection, query } = screen;
  const { error } = forecasts.resource;
  if (showsInPlace(error)) {
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  const row = selection.selected;
  const card = (className: string) =>
    screen.showsCard && row && list ? (
      <ForecastTrendCard
        className={className}
        hourly={list.granularity === "hourly"}
        view={query.view}
        withheld={list.withheld_actions}
        {...{ row, words, access }}
        onView={query.chooseView}
        onOpen={screen.openCell}
      />
    ) : null;
  const loading = !list && forecasts.resource.status !== "error";
  return (
    <>
      <ForecastHeader {...{ workspaceId, list, zone, words }} />
      {list ? <ForecastBanners {...{ list, zone, words }} /> : null}
      <div className="flex flex-wrap items-stretch gap-page-region">
        <ForecastPanel
          {...{ workspaceId, screen, words, access }}
          detail={card("tablet:hidden")}
        />
        {loading ? (
          <ForecastTrendSkeleton className="grow basis-detail-side max-tablet:hidden" />
        ) : (
          card(
            "grow basis-detail-side max-tablet:hidden wide:max-w-detail-side-wide",
          )
        )}
      </div>
    </>
  );
}
// D8 Capacity forecast (D8 §4): the header, the banners, the table card and the trend card beside it; A8 or A9 in place on a 403 or 404.
