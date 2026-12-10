import { tokens } from "@cellscribe/tokens";

import { drawHubs, drawLinks } from "./globe-links";
import type { GlobeModel } from "./globe-model";
import { drawDots, type GlobeView, turnOf } from "./globe-turn";

export function drawGlobe(
  context: CanvasRenderingContext2D,
  model: GlobeModel,
  view: GlobeView,
) {
  const turn = turnOf(view);
  const dot = tokens.globe.dot * view.scale;
  context.clearRect(0, 0, view.size, view.size);
  if (view.sea) {
    context.fillStyle = view.palette.sea;
    drawDots(context, model.sea, turn, dot, tokens.globe.seaAlpha);
  }
  context.fillStyle = view.palette.land;
  drawDots(context, model.land, turn, dot, tokens.globe.landAlpha);
  drawLinks(context, model, turn, view);
  drawHubs(context, model, turn, view);
  context.globalAlpha = 1;
}
// Draws one frame of the globe: the sea and land dots, then the links with their signals, then the hubs with their pulses.
