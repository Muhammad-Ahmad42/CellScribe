import { tokens } from "@cellscribe/tokens";

import { drawGlobe } from "./globe-frame";
import { buildGlobe, type GlobeModel } from "./globe-model";
import type { GlobePalette, GlobeView } from "./globe-turn";

const STILL = "(prefers-reduced-motion: reduce)";
const SMALL = `(max-width: ${tokens.breakpoint.tablet - 1}px)`;
const START = (-38 * Math.PI) / 180;
const settings = tokens.globe;

type Loop = {
  frame: number;
  last: number;
  shown: boolean;
  size: number;
  scale: number;
};

function readPalette(): GlobePalette {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string) =>
    style.getPropertyValue(`--color-globe-${name}`).trim();
  return {
    land: read("land"),
    sea: read("sea"),
    hub: read("hub"),
    line: read("line"),
  };
}

function viewAt(loop: Loop, now: number, moving: boolean, small: boolean) {
  const seconds = moving ? now / 1000 : 0;
  const view: Omit<GlobeView, "palette"> = {
    size: loop.size,
    scale: loop.scale,
    seconds,
    angle: START + (2 * Math.PI * seconds) / settings.period,
    moving,
    sea: !small,
  };
  return view;
}

function fit(canvas: HTMLCanvasElement, loop: Loop) {
  loop.scale = Math.min(window.devicePixelRatio || 1, settings.dpr);
  loop.size = Math.round(canvas.clientWidth * loop.scale);
  canvas.width = loop.size;
  canvas.height = loop.size;
}

export function startGlobe(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
) {
  const still = window.matchMedia(STILL);
  const small = window.matchMedia(SMALL);
  const loop: Loop = { frame: 0, last: 0, shown: true, size: 0, scale: 1 };
  let palette = readPalette();
  let model: GlobeModel | undefined;
  const draw = (now: number) => {
    if (loop.size === 0) return;
    model ??= buildGlobe();
    const view = viewAt(loop, now, !still.matches, small.matches);
    drawGlobe(context, model, { ...view, palette });
  };
  const tick = (now: number) => {
    loop.frame = requestAnimationFrame(tick);
    const fps = small.matches ? settings.fpsSmall : settings.fps;
    if (!loop.shown || still.matches || now - loop.last < 1000 / fps) return;
    loop.last = now;
    draw(now);
  };
  const resize = () => {
    fit(canvas, loop);
    palette = readPalette();
    draw(performance.now());
  };
  return watch(canvas, loop, still, { tick, resize });
}

type Handlers = { tick: FrameRequestCallback; resize: () => void };

function watch(
  canvas: HTMLCanvasElement,
  loop: Loop,
  still: MediaQueryList,
  { tick, resize }: Handlers,
) {
  const sized = new ResizeObserver(resize);
  const theme = new MutationObserver(resize);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  const seen = new IntersectionObserver(([entry]) => {
    loop.shown = entry?.isIntersecting ?? false;
  });
  sized.observe(canvas);
  seen.observe(canvas);
  still.addEventListener("change", resize);
  loop.frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(loop.frame);
    sized.disconnect();
    theme.disconnect();
    seen.disconnect();
    still.removeEventListener("change", resize);
  };
}
// Runs the globe: a capped rate while on screen, one still frame under reduced motion, its colours again on a theme change.
