import type { HeatmapDay, HeatmapRow } from "@/components/data-viz/heatmap";
import type { MapScene, MapState } from "@/components/data-viz/map-panel";
import { fillTemplate, formatShortDay } from "@/lib/format";

import type {
  CellState,
  HeatmapRowData,
  HeatmapSquare,
  NetworkSite,
} from "../schemas/network-health-schema";
import type { NetworkHealthWords } from "./network-health-words";

const LEVELS = [0, 1, 2, 3] as const;

export function kitDay(square: HeatmapSquare): HeatmapDay {
  return {
    level: LEVELS[square.level ?? 0] ?? 0,
    critical: square.critical,
    missing: square.level === null,
  };
}

export const kitRows = (rows: readonly HeatmapRowData[]): HeatmapRow[] =>
  rows.map((row) => ({ label: row.name, days: row.squares.map(kitDay) }));

export function axisOf(days: readonly string[]) {
  const first = days[0];
  const last = days.at(-1);
  return {
    start: first ? formatShortDay(first) : "",
    end: last ? formatShortDay(last) : "",
  };
}

export const mapStateOf = (state: CellState): MapState =>
  state === "no_data" ? "nodata" : state;

export function sceneOf(
  sites: readonly NetworkSite[],
  words: NetworkHealthWords,
): MapScene {
  const sectors = sites.flatMap(({ lat, lon, cells }) =>
    lat === null || lon === null
      ? []
      : cells.map((cell) => ({
          id: String(cell.id),
          label: fillTemplate(words.map.sectorSaid, {
            cell: cell.name,
            state: words.map.legend[cell.state],
          }),
          lat,
          lon,
          azimuth: cell.azimuth_deg,
          state: mapStateOf(cell.state),
        })),
  );
  return { sectors, points: [] };
}

export const siteOfCell = (sites: readonly NetworkSite[], cellId: string) =>
  sites.find((site) => site.cells.some((cell) => String(cell.id) === cellId));

export const placedCount = (sites: readonly NetworkSite[]) =>
  sites.filter((site) => site.lat !== null && site.lon !== null).length;

type StateInput = {
  from: string | null;
  rows: readonly unknown[];
  ignored_filters: readonly string[];
};

export function healthStateKind(
  list: StateInput,
  context: { group: string | null; noGroups: boolean },
): "empty" | "noGroups" | "noMatch" | "groupGone" | null {
  if (list.from === null) return "empty";
  if (context.group && list.ignored_filters.includes("group")) {
    return "groupGone";
  }
  if (list.rows.length > 0) return null;
  return context.noGroups && !context.group ? "noGroups" : "noMatch";
}
// D6's data in the kit's terms (D6 §4, §5): a square as a Heatmap day, an axis, and the sites as the MapPanel's scene of sectors.
