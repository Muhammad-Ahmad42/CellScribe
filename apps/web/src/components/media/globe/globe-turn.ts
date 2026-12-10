import { tokens } from "@cellscribe/tokens";

import type { Vec } from "./globe-model";

export type GlobePalette = {
  land: string;
  sea: string;
  hub: string;
  line: string;
};

export type GlobeView = {
  size: number;
  scale: number;
  seconds: number;
  angle: number;
  moving: boolean;
  sea: boolean;
  palette: GlobePalette;
};

export type Turn = {
  cos: number;
  sin: number;
  ct: number;
  st: number;
  radius: number;
  centre: number;
};

export type Spot = { x: number; y: number; z: number };

const LEVELS = 4;

export function turnOf(view: GlobeView): Turn {
  const tilt = (tokens.globe.tilt * Math.PI) / 180;
  const centre = view.size / 2;
  return {
    cos: Math.cos(view.angle),
    sin: Math.sin(view.angle),
    ct: Math.cos(tilt),
    st: Math.sin(tilt),
    radius: centre * 0.995,
    centre,
  };
}

export function spot(point: Vec, turn: Turn): Spot {
  const turned = point.z * turn.cos - point.x * turn.sin;
  const x = point.x * turn.cos + point.z * turn.sin;
  const y = point.y * turn.ct - turned * turn.st;
  return {
    x: turn.centre + x * turn.radius,
    y: turn.centre - y * turn.radius,
    z: point.y * turn.st + turned * turn.ct,
  };
}

export function drawDots(
  context: CanvasRenderingContext2D,
  points: readonly Vec[],
  turn: Turn,
  size: number,
  alpha: number,
) {
  const paths = Array.from({ length: LEVELS }, () => new Path2D());
  const { cos, sin, ct, st, radius, centre } = turn;
  const start = centre - size / 2;
  for (const point of points) {
    const turned = point.z * cos - point.x * sin;
    const z = point.y * st + turned * ct;
    if (z <= 0) continue;
    const x = start + (point.x * cos + point.z * sin) * radius;
    const y = start - (point.y * ct - turned * st) * radius;
    paths[Math.min(LEVELS - 1, Math.floor(z * LEVELS))]?.rect(x, y, size, size);
  }
  paths.forEach((path, level) => {
    context.globalAlpha = alpha * (0.45 + (0.55 * (level + 1)) / LEVELS);
    context.fill(path);
  });
}
// The globe's turn and tilt: projecting a point to the canvas, and drawing dots in four depth bands without a per-dot allocation.
