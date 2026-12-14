export type Point = { x: number; y: number };
export type Box = { width: number; height: number; rtl: boolean };
export type Geometry = {
  hoop: { left: number; top: number; size: number };
  rim: Point;
  floor: number;
  net: number;
};

export const RIM_AT = 0.92;
const FLOOR_GAP = 28;

export const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

export const mirrorX = (x: number, width: number) => width - x;

export function courtGeometry(box: Box): Geometry {
  const size = clamp(box.width * 0.28, 64, 112);
  const inset = box.width * 0.04;
  const ltrLeft = box.width - inset - size;
  const left = box.rtl ? mirrorX(ltrLeft + size, box.width) : ltrLeft;
  const top = box.height * 0.06;
  return {
    hoop: { left, top, size },
    rim: { x: left + size * 0.5, y: top + size * 0.42 },
    floor: box.height - FLOOR_GAP,
    net: size * 0.4,
  };
}

export function controlPoint(from: Point, to: Point, height: number): Point {
  return {
    x: (from.x + to.x) / 2,
    y: clamp(Math.min(from.y, to.y) - height / 3, 0, height),
  };
}

export function pointAt(from: Point, via: Point, to: Point, t: number): Point {
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return {
    x: a * from.x + b * via.x + c * to.x,
    y: a * from.y + b * via.y + c * to.y,
  };
}

export function shotPoint(
  from: Point,
  geo: Geometry,
  height: number,
  t: number,
): Point {
  const along = clamp(t, 0, 1);
  if (along <= RIM_AT) {
    const via = controlPoint(from, geo.rim, height);
    return pointAt(from, via, geo.rim, along / RIM_AT);
  }
  const drop = (along - RIM_AT) / (1 - RIM_AT);
  return { x: geo.rim.x, y: geo.rim.y + geo.net * drop };
}

export function spread(
  base: number,
  index: number,
  count: number,
  gap: number,
  width: number,
): number {
  return clamp(
    base + (index - (count - 1) / 2) * gap,
    gap / 2,
    width - gap / 2,
  );
}
// The shot's pure geometry: the court's hoop and floor, the arc from the launch point to the rim, the drop through the net.
