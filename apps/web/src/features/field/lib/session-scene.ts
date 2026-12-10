import type { MapScene, MapSector } from "@/components/data-viz/map-panel";

import type {
  FieldSession,
  SessionTrack,
} from "../schemas/field-session-schema";

function sectorsOf({ site }: FieldSession["visit"]): MapSector[] {
  const { lat, lon } = site;
  if (lat === null || lon === null) return [];
  return site.cells.flatMap(({ id, name, azimuth_deg: azimuth }) =>
    azimuth === null
      ? []
      : [
          {
            id: `cell-${id}`,
            label: name,
            lat,
            lon,
            azimuth,
            state: "neutral",
          },
        ],
  );
}

function pointsOf(
  session: FieldSession,
  pointLabel: (number: number) => string,
): MapScene["points"] {
  return session.points.flatMap(({ id, number, lat, lon }) =>
    lat === null || lon === null
      ? []
      : [{ id, label: pointLabel(number), lat, lon, number }],
  );
}

export function sceneOf(
  session: FieldSession,
  track: SessionTrack | null,
  pointLabel: (number: number) => string,
): MapScene {
  const sectors = sectorsOf(session.visit);
  const points = pointsOf(session, pointLabel);
  const line = (track?.line.coordinates ?? []).map(
    ([lon = 0, lat = 0]) => [lon, lat] as const,
  );
  return line.length > 1
    ? { sectors, points, track: { coordinates: line } }
    : { sectors, points };
}
// The map's scene for a session (K14 §5): the site's cells as neutral sectors, numbered points, and a route's line.
