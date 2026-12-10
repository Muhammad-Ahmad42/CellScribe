"use client";

import { useEffect, useMemo } from "react";

import { ChartLegend } from "@/components/data-viz/chart-legend";
import { MapPanel, type MapScene } from "@/components/data-viz/map-panel";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate, formatDayWithYear } from "@/lib/format";
import { mergeClasses } from "@/lib/styling/variants";

import type { NetworkHealthWords } from "../lib/network-health-words";
import type { MapTiles } from "../schemas/network-health-schema";

const MARKS = {
  critical: "border border-critical bg-critical-soft",
  major: "border border-warning bg-warning-soft",
  minor: "border border-info bg-info-soft",
  normal: "border border-success bg-success-soft",
  no_data: "border border-neutral bg-neutral-soft",
} as const;
const SWATCH = "size-heatmap-swatch rounded-heatmap-cell";
const FRAME = "aspect-4/3 max-tablet:aspect-square";
const COPYRIGHT = "https://www.openstreetmap.org/copyright";

const tileStyle = ({ style }: MapTiles) => (style ? { style } : {});

type NetworkMapCardProps = {
  scene: MapScene;
  selectedId: string | null;
  tiles: MapTiles | null;
  day: string | null;
  siteCount: number;
  group: string | null;
  words: NetworkHealthWords;
  onSelect: (id: string) => void;
  onFailure: (kind: "tiles" | "webgl" | "chunk") => void;
};

export function NetworkMapCard(props: NetworkMapCardProps) {
  const { scene, selectedId, tiles, day, siteCount, group, words } = props;
  const { map } = words;
  const { onFailure } = props;
  const drawable = tiles ? tiles.webgl : true;
  useEffect(() => {
    if (!drawable) onFailure("webgl");
  }, [drawable, onFailure]);
  const labels = useMemo(
    () => ({
      ...map.labels,
      map: fillTemplate(map.labels.map, {
        count: siteCount,
        group: group ?? words.everyGroup,
      }),
    }),
    [map.labels, siteCount, group, words.everyGroup],
  );
  const items = (Object.keys(MARKS) as (keyof typeof MARKS)[]).map((key) => ({
    key,
    mark: mergeClasses(SWATCH, MARKS[key]),
    label: map.legend[key],
  }));
  return (
    <Card
      asChild
      padding="none"
      className="min-w-0 grow-2 basis-detail-main overflow-hidden"
    >
      <section aria-label={map.title}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-card-inline pt-card-head-start pb-3">
          <ChartLegend items={items} className="gap-x-heatmap-legend" />
          <span className="text-meta text-text-muted">
            {fillTemplate(map.states, {
              day: day ? formatDayWithYear(day) : "",
            })}
          </span>
        </div>
        {!tiles ? (
          <Skeleton className={mergeClasses(FRAME, "w-full rounded-none")} />
        ) : !tiles.webgl ? (
          <Skeleton className={mergeClasses(FRAME, "w-full rounded-none")} />
        ) : (
          <MapPanel
            form="network"
            onFailure={props.onFailure}
            scene={scene}
            selectedId={selectedId}
            onSelect={props.onSelect}
            labels={labels}
            {...tileStyle(tiles)}
            attribution={
              tiles.style
                ? { text: map.attribution, href: COPYRIGHT }
                : undefined
            }
            className={FRAME}
          />
        )}
      </section>
    </Card>
  );
}
// D6's map card (D6 §4, §8): the legend and "States on {day}", then the shared map panel, or the notice when the browser can't draw it.
