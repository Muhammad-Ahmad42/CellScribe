import type { MapPoint, MapScene, MapSector } from "./map-types";

export const MAP_GEOMETRY = {
  sectorMetres: 450,
  circleMetres: 160,
  defaultBeamwidth: 65,
  arcSteps: 12,
  metresPerDegree: 111_320,
  fitPadding: 48,
  fitMaxZoom: 15,
  panFraction: 0.25,
  siteZoom: 14,
} as const;

type Position = [number, number];

function offset(lat: number, lon: number, bearing: number, metres: number) {
  const radians = (bearing * Math.PI) / 180;
  const north = (Math.cos(radians) * metres) / MAP_GEOMETRY.metresPerDegree;
  const east =
    (Math.sin(radians) * metres) /
    (MAP_GEOMETRY.metresPerDegree * Math.cos((lat * Math.PI) / 180));
  return [lon + east, lat + north] satisfies Position;
}

export function sectorRing(sector: MapSector): Position[] {
  const { lat, lon, azimuth } = sector;
  const steps = MAP_GEOMETRY.arcSteps;
  if (azimuth === null) {
    const ring = Array.from({ length: steps * 2 }, (_, index) =>
      offset(lat, lon, (index * 360) / (steps * 2), MAP_GEOMETRY.circleMetres),
    );
    return [...ring, ring[0] as Position];
  }
  const width = sector.beamwidth ?? MAP_GEOMETRY.defaultBeamwidth;
  const arc = Array.from({ length: steps + 1 }, (_, index) =>
    offset(
      lat,
      lon,
      azimuth - width / 2 + (index * width) / steps,
      MAP_GEOMETRY.sectorMetres,
    ),
  );
  return [[lon, lat], ...arc, [lon, lat]];
}

export function sectorFeatures(sectors: readonly MapSector[]) {
  return {
    type: "FeatureCollection" as const,
    features: sectors.map((sector) => ({
      type: "Feature" as const,
      properties: { id: sector.id, state: sector.state },
      geometry: { type: "Polygon" as const, coordinates: [sectorRing(sector)] },
    })),
  };
}

export function trackFeature(
  coordinates: readonly (readonly [number, number])[],
) {
  return {
    type: "Feature" as const,
    properties: {},
    geometry: {
      type: "LineString" as const,
      coordinates: coordinates.map(([lon, lat]) => [lon, lat] as Position),
    },
  };
}

export function scenePositions(scene: MapScene): Position[] {
  const places = [...scene.sectors, ...scene.points] as (
    MapSector | MapPoint
  )[];
  return [
    ...places.map((place) => [place.lon, place.lat] as Position),
    ...(scene.track?.coordinates ?? []).map(
      ([lon, lat]) => [lon, lat] as Position,
    ),
  ];
}

export function sceneBounds(scene: MapScene): [Position, Position] | null {
  const positions = scenePositions(scene);
  if (positions.length === 0) return null;
  const lons = positions.map(([lon]) => lon);
  const lats = positions.map(([, lat]) => lat);
  return [
    [Math.min(...lons), Math.min(...lats)],
    [Math.max(...lons), Math.max(...lats)],
  ];
}

export function placeCentre(scene: MapScene, id: string): Position | null {
  const place = [...scene.sectors, ...scene.points].find(
    (candidate) => candidate.id === id,
  );
  return place ? [place.lon, place.lat] : null;
}

export function sceneSignature(scene: MapScene): string {
  return [
    ...scene.sectors.map((sector) => sector.id),
    ...scene.points.map((point) => point.id),
    scene.track ? scene.track.coordinates.length : 0,
  ].join("|");
}
// The map's geometry in plain numbers: sector wedges and circles in degrees, the scene's bounds, a place's centre.
