import { tokens } from "@cellscribe/tokens";

import type { GlobeModel } from "./globe-model";
import { type GlobeView, type Spot, spot, type Turn } from "./globe-turn";

const ACTIVE = 0.42;
const PULSE = 0.3;
const settings = tokens.globe;

export function phase(seconds: number, period: number, offset: number) {
  return (((seconds / period + offset) % 1) + 1) % 1;
}

function dot(context: CanvasRenderingContext2D, at: Spot, radius: number) {
  context.beginPath();
  context.arc(at.x, at.y, radius, 0, Math.PI * 2);
}

function trace(context: CanvasRenderingContext2D, spots: readonly Spot[]) {
  context.beginPath();
  spots.forEach((at, step) => {
    if (at.z <= 0) return;
    const before = spots[step - 1];
    if (before && before.z > 0) context.lineTo(at.x, at.y);
    else context.moveTo(at.x, at.y);
  });
  context.stroke();
}

function signal(
  context: CanvasRenderingContext2D,
  spots: readonly Spot[],
  share: number,
  view: GlobeView,
) {
  const at = spots[Math.round(share * (spots.length - 1))];
  if (!at || at.z <= 0) return;
  context.globalAlpha = Math.sin(Math.PI * share);
  dot(context, at, 2.2 * view.scale);
  context.fill();
}

export function drawLinks(
  context: CanvasRenderingContext2D,
  model: GlobeModel,
  turn: Turn,
  view: GlobeView,
) {
  context.strokeStyle = view.palette.line;
  context.fillStyle = view.palette.hub;
  context.lineWidth = view.scale;
  model.arcs.forEach((points, index) => {
    const spots = points.map((point) => spot(point, turn));
    const period = settings.signal + (index % 5) * 1.7;
    const share = phase(view.seconds, period, index * 0.37);
    const live = view.moving && share < ACTIVE;
    const glow = live ? 1 + Math.sin((Math.PI * share) / ACTIVE) : 1;
    context.globalAlpha = settings.lineAlpha * glow;
    trace(context, spots);
    if (live) signal(context, spots, share / ACTIVE, view);
  });
}

export function drawHubs(
  context: CanvasRenderingContext2D,
  model: GlobeModel,
  turn: Turn,
  view: GlobeView,
) {
  context.fillStyle = view.palette.hub;
  context.strokeStyle = view.palette.hub;
  model.hubs.forEach((point, index) => {
    const at = spot(point, turn);
    if (at.z <= 0) return;
    context.globalAlpha = 0.35 + 0.55 * at.z;
    dot(context, at, 1.8 * view.scale);
    context.fill();
    const period = settings.pulse + (index % 4) * 1.3;
    const share = phase(view.seconds, period, index * 0.29) / PULSE;
    if (!view.moving || share > 1) return;
    context.globalAlpha = (1 - share) * 0.7 * at.z;
    dot(context, at, (2 + 9 * share) * view.scale);
    context.stroke();
  });
}
// The globe's links and hubs: each link lights up in its own cycle with a signal running along it, and each hub sends a fading ring.
