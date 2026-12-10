import { tokens } from "@cellscribe/tokens";

import { LAND_EAST, WATER } from "./land-east";
import { HUBS, LINKS } from "./globe-network";
import { LAND_WEST } from "./land-west";

export type Vec = { x: number; y: number; z: number };
export type GlobeModel = {
  land: readonly Vec[];
  sea: readonly Vec[];
  hubs: readonly Vec[];
  arcs: readonly (readonly Vec[])[];
};

type Pair = { lon: number; lat: number };
type Ring = { points: readonly Pair[]; box: readonly number[] };

const RAD = Math.PI / 180;
const POLE = -72;
const SEA_EVERY = 3;
const ARC_STEPS = 28;

function toRing(flat: readonly number[]): Ring {
  const points: Pair[] = [];
  for (let index = 0; index + 1 < flat.length; index += 2) {
    points.push({ lon: flat[index] ?? 0, lat: flat[index + 1] ?? 0 });
  }
  const lons = points.map((point) => point.lon);
  const lats = points.map((point) => point.lat);
  const box = [
    Math.min(...lons),
    Math.max(...lons),
    Math.min(...lats),
    Math.max(...lats),
  ];
  return { points, box };
}

function inside({ points, box }: Ring, lon: number, lat: number): boolean {
  const [west = 0, east = 0, south = 0, north = 0] = box;
  if (lon < west || lon > east || lat < south || lat > north) return false;
  let hit = false;
  let previous = points[points.length - 1];
  for (const point of points) {
    if (previous && point.lat > lat !== previous.lat > lat) {
      const cross =
        ((previous.lon - point.lon) * (lat - point.lat)) /
          (previous.lat - point.lat) +
        point.lon;
      if (lon < cross) hit = !hit;
    }
    previous = point;
  }
  return hit;
}

const LAND = [...LAND_WEST, ...LAND_EAST].map(toRing);
const LAKES = WATER.map(toRing);

export function isLand(lon: number, lat: number): boolean {
  if (lat < POLE) return true;
  if (LAKES.some((ring) => inside(ring, lon, lat))) return false;
  return LAND.some((ring) => inside(ring, lon, lat));
}

export function toVec(lon: number, lat: number, lift = 1): Vec {
  const across = Math.cos(lat * RAD) * lift;
  return {
    x: across * Math.sin(lon * RAD),
    y: Math.sin(lat * RAD) * lift,
    z: across * Math.cos(lon * RAD),
  };
}

function grid(): Pick<GlobeModel, "land" | "sea"> {
  const land: Vec[] = [];
  const sea: Vec[] = [];
  const step = tokens.globe.step;
  for (let row = 0, lat = -90 + step / 2; lat < 90; row += 1, lat += step) {
    const count = Math.max(1, Math.round((360 * Math.cos(lat * RAD)) / step));
    for (let column = 0; column < count; column += 1) {
      const lon = -180 + ((column + (row % 2) / 2) * 360) / count;
      if (isLand(lon, lat)) land.push(toVec(lon, lat));
      else if (row % SEA_EVERY === 0 && column % SEA_EVERY === 0)
        sea.push(toVec(lon, lat));
    }
  }
  return { land, sea };
}

function arc(from: Vec, to: Vec): Vec[] {
  const angle = Math.acos(
    Math.min(1, from.x * to.x + from.y * to.y + from.z * to.z),
  );
  const steps = Array.from(
    { length: ARC_STEPS + 1 },
    (_, index) => index / ARC_STEPS,
  );
  return steps.map((share) => {
    const a = Math.sin((1 - share) * angle) / Math.sin(angle);
    const b = Math.sin(share * angle) / Math.sin(angle);
    const lift =
      1 + tokens.globe.lift * Math.sin(Math.PI * share) * Math.min(1, angle);
    return {
      x: (a * from.x + b * to.x) * lift,
      y: (a * from.y + b * to.y) * lift,
      z: (a * from.z + b * to.z) * lift,
    };
  });
}

export function buildGlobe(): GlobeModel {
  const hubs = HUBS.map(([lon, lat]) => toVec(lon, lat));
  const arcs = LINKS.flatMap(([start, end]) => {
    const from = hubs[start];
    const to = hubs[end];
    return from && to ? [arc(from, to)] : [];
  });
  return { ...grid(), hubs, arcs };
}
// The globe's model: land and sparse sea dots on an even grid, the hubs, and the lifted great-circle links between them.
