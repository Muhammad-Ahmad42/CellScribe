import { C, ROLE } from "../lib/theme.mjs";
import { discHead, genHead } from "./bots.mjs";
import { at, circ, curve } from "./kit.mjs";
import { pile, sheet } from "./props.mjs";
import { DEFS, H, W, blob, lines, paper, stamp, t } from "./scene.mjs";

const CX = 790;
const CY = 425;
const RX = 360;
const RY = 205;

const STOPS = [
  [210, "real", ["batch of 500", "real rows"], [560, 322, "start"]],
  [270, "gen", ["G makes", "500 fakes"], [790, 292, "middle"]],
  [330, "disc", ["D scores", "all 1,000"], [1020, 322, "end"]],
  [30, "loss", ["loss:", "cross-entropy"], [1020, 520, "end"]],
  [90, "back", ["backprop:", "gradients"], [790, 560, "middle"]],
  [150, "adam", ["Adam step:", "D, then G"], [560, 520, "start"]],
];

function where(deg) {
  const a = (deg * Math.PI) / 180;
  return [CX + RX * Math.cos(a), CY + RY * Math.sin(a)];
}

function track() {
  const field = `<ellipse cx="${CX}" cy="${CY}" rx="${RX - 40}" ry="${RY - 40}" fill="${C.tint}"/>`;
  const lane = `<ellipse cx="${CX}" cy="${CY}" rx="${RX}" ry="${RY}" fill="none" stroke="#E2876A" stroke-width="58" opacity="0.85"/>`;
  const dash = `<ellipse cx="${CX}" cy="${CY}" rx="${RX}" ry="${RY}" fill="none" stroke="${C.white}" stroke-width="3" stroke-dasharray="16 14"/>`;
  return field + lane + dash;
}

function badge(kind) {
  if (kind === "gen") return at(-50, -46, genHead(), 0.62);
  if (kind === "disc") return at(-50, -46, discHead(), 0.62);
  if (kind === "real") return circ(0, 0, 46, C.white, 'filter="url(#lift)"') + at(-34, -28, sheet(ROLE.real), 0.4);
  const glyph = { loss: "L", back: "∇", adam: "A" }[kind];
  const fill = { loss: C.ink, back: C.jade, adam: C.sage }[kind];
  return circ(0, 0, 44, fill, 'filter="url(#lift)"') + t(0, 15, glyph, 40, C.white, { weight: 900 });
}

function stop(index) {
  const [deg, kind, words, [lx, ly, anchor]] = STOPS[index];
  const [x, y] = where(deg);
  return `<g transform="translate(${x} ${y})">${badge(kind)}</g>` + lines(lx, ly, words, 18, C.ink, { anchor, weight: 800, gap: 21 });
}

function prep() {
  const steps = ["raw workbook", "“/0”, NIL → missing", "scale to [−1, 1]", "split 80/20 by cell"];
  const rows = steps.map((s, i) => circ(62, 236 + i * 72, 20, C.jade) + t(62, 243 + i * 72, String(i + 1), 20, C.white, { weight: 900 }) + t(94, 243 + i * 72, s, 19, C.ink, { anchor: "start", weight: 700 }));
  return t(42, 186, "BEFORE THE RACE", 17, C.jade, { anchor: "start", weight: 900, spacing: 2 }) + rows.join("") + curve(170, 540, 300, 520, 418, 352, C.jade, 5);
}

function counter() {
  const big = t(CX, 432, "300", 76, C.ink, { weight: 900 }) + t(CX, 462, "laps = epochs", 20, C.sage, { weight: 700 });
  const small = t(CX, 496, "learning rate 2 × 10⁻⁴ · β₁ = 0.5", 16, C.sage, { weight: 700 });
  return big + small + stamp(CX + 150, 380, "PROPOSED", C.genDark, 10, 13);
}

function finish() {
  return at(1180, 560, pile(ROLE.gen, true), 0.42) + t(1235, 520, "after lap 300:", 18, C.genDark) + t(1235, 680, "keep G, sample fakes", 18, C.genDark) + curve(1120, 560, 1150, 590, 1176, 600, C.gen, 5);
}

export const training = {
  id: "scene-6",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: paper(blob(170, 400, 200, 260, C.surface3, 0, 0.7), blob(1230, 600, 130, 120, C.genSoft)) + track() },
    { id: "prep", svg: prep() },
    ...STOPS.map((_, i) => ({ id: `stop-${i}`, svg: stop(i) })),
    { id: "counter", svg: counter() },
    { id: "finish", svg: finish() },
  ],
};
// Scene 6: training as 300 laps around a track with six stops, after four data-preparation steps.
