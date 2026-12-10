import { C } from "../lib/theme.mjs";
import { at, circ, rr, seg, stroke } from "./kit.mjs";

export const CHIP = { w: 124, h: 80 };
export const NOISE = { w: 110, h: 110 };
export const DIAL = { w: 170, h: 104 };
export const TOWER = { w: 120, h: 170 };
export const LOCK = { w: 56, h: 64 };
export const NOTE = { w: 200, h: 130 };

const DOTS = [[30, 40, 4], [48, 27, 3], [70, 34, 5], [85, 55, 3], [77, 78, 4], [53, 86, 3], [29, 68, 5], [44, 54, 3], [63, 60, 4], [59, 43, 3], [39, 82, 3], [73, 48, 3]];

export function rowChip(p, dashed = false) {
  const edge = `stroke="${p.main}" stroke-width="3.5" ${dashed ? 'stroke-dasharray="8 6"' : ""}`;
  const fill = (row, col) => ((row * 3 + col) % 4 === 0 ? p.mid : p.soft);
  const cells = [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => rr(12 + col * 34, 32 + row * 14, 30, 9, 3, fill(row, col))));
  return rr(2, 2, 120, 76, 12, C.white, edge) + rr(12, 12, 100, 12, 4, p.main) + cells.join("");
}

export function chipStack(p, dashed, count = 3) {
  const layers = [];
  for (let index = count - 1; index >= 0; index -= 1) layers.push(at(index * 12, (count - 1 - index) * 10, rowChip(p, dashed)));
  return layers.join("");
}

export function noise() {
  const ring = circ(55, 55, 50, C.white, `stroke="${C.borderStrong}" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"`);
  const dots = DOTS.map(([x, y, r], index) => circ(x, y, r, C.sage, `opacity="${0.35 + (index % 4) * 0.18}"`));
  return ring + dots.join("");
}

export function dial(needle, hub, tip = [127, 47]) {
  const arc = (d, colour) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="16"/>`;
  const left = arc("M15 90 A70 70 0 0 1 85 20", C.gen);
  const right = arc("M85 20 A70 70 0 0 1 155 90", C.emerald);
  return left + right + seg(85, 90, tip[0], tip[1], needle, 6) + circ(85, 90, 10, hub);
}

export function tower(mast, accent) {
  const legs = stroke("M24 166 L60 36 L96 166", mast, 6);
  const braces = seg(33, 134, 87, 134, mast, 4) + seg(42, 100, 78, 100, mast, 4) + seg(51, 66, 69, 66, mast, 4);
  const cross = seg(33, 134, 78, 100, mast, 3, 'opacity="0.6"') + seg(87, 134, 42, 100, mast, 3, 'opacity="0.6"');
  const top = seg(60, 36, 60, 12, mast, 5) + rr(40, 28, 10, 28, 3, accent) + rr(70, 28, 10, 28, 3, accent);
  const waves = stroke("M26 22 Q14 34 26 46", accent, 4) + stroke("M12 12 Q-6 34 12 56", accent, 4, 'opacity="0.55"');
  const mirrored = stroke("M94 22 Q106 34 94 46", accent, 4) + stroke("M108 12 Q126 34 108 56", accent, 4, 'opacity="0.55"');
  return legs + braces + cross + top + waves + mirrored;
}

export function lock(fill, hole) {
  const shackle = stroke("M16 30 V20 A12 12 0 0 1 40 20 V30", fill, 7);
  return shackle + rr(4, 26, 48, 36, 9, fill) + circ(28, 41, 5, hole) + seg(28, 44, 28, 52, hole, 4);
}

export function noteCard() {
  const frame = rr(1.5, 1.5, 197, 127, 14, C.white, `stroke="${C.borderStrong}" stroke-width="3"`);
  const header = rr(14, 14, 18, 18, 5, C.emerald) + rr(40, 19, 74, 8, 4, C.borderStrong);
  const lines = [46, 60, 74].map((y, index) => rr(14, y, 172 - index * 26, 7, 3.5, C.surface3)).join("");
  const figures = rr(64, 46, 28, 7, 3.5, C.emerald) + rr(110, 60, 22, 7, 3.5, C.emerald);
  const check = rr(14, 94, 172, 24, 12, C.tint) + stroke("M26 106 L31 111 L40 101", C.jade, 3.5) + rr(50, 102, 96, 8, 4, C.jade, 'opacity="0.55"');
  return frame + header + lines + figures + check;
}
// Reusable picture parts: data rows, the noise source, the verdict dial, a cell tower, a lock and a CellScribe note.
