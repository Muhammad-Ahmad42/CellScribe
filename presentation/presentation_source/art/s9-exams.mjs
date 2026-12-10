import { C, ROLE } from "../lib/theme.mjs";
import { discHead } from "./bots.mjs";
import { arrow, at, circ, rr, stroke } from "./kit.mjs";
import { curveChart, padlock, sheet } from "./props.mjs";
import { DEFS, H, W, blob, paper, stamp, t } from "./scene.mjs";

const X = [190, 510, 830, 1150];

function card(cx, inner) {
  return rr(cx - 125, 150, 250, 190, 30, C.white, 'filter="url(#soft)"') + inner;
}

function fidelity() {
  return card(X[0], at(X[0] - 100, 210, curveChart(C.emerald, 0) + curveChart(C.gen, 14), 1.0));
}

function utility() {
  const left = at(X[1] - 105, 205, sheet(ROLE.gen, { fake: true }), 0.48);
  const right = circ(X[1] + 62, 245, 40, C.emerald) + stroke(`M${X[1] + 44} 246 L${X[1] + 58} 260 L${X[1] + 82} 232`, C.white, 9);
  return card(X[1], left + arrow(X[1] - 14, 245, X[1] + 16, 245, C.ink, 5) + right);
}

function detect() {
  return card(X[2], at(X[2] - 64, 186, discHead(), 0.8) + t(X[2] + 80, 230, "?", 60, C.disc, { weight: 900 }));
}

function privacy() {
  const shield = `<path d="M${X[3]} 180 L${X[3] + 70} 206 Q${X[3] + 70} 290 ${X[3]} 320 Q${X[3] - 70} 290 ${X[3] - 70} 206 Z" fill="${C.tint}"/>`;
  return card(X[3], shield + at(X[3] - 40, 206, padlock(), 1.0));
}

function caption(cx, title, test, pass) {
  const words = t(cx, 384, title, 28, C.ink, { weight: 900 }) + t(cx, 414, test, 17, C.sage, { weight: 700 }) + t(cx, 442, pass, 18, C.genDark, { weight: 800 });
  return words + stamp(cx + 64, 168, "NOT RUN YET", C.critical, 9, 12);
}

function donut() {
  const r = 52;
  const len = 2 * Math.PI * r;
  const ring = `<circle cx="150" cy="610" r="${r}" fill="none" stroke="${C.emerald}" stroke-width="26"/><circle cx="150" cy="610" r="${r}" fill="none" stroke="${C.sage}" stroke-width="26" stroke-dasharray="${(len * 0.181).toFixed(1)} ${len}" transform="rotate(-90 150 610)"/>`;
  const words = t(232, 596, "18.1% outages", 24, C.ink, { anchor: "start", weight: 900 }) + t(232, 624, "≈ 9,900 rows left to learn from", 17, C.sage, { anchor: "start", weight: 700 });
  return ring + words;
}

function bars() {
  const data = [["before", 74.5, C.sage], ["episode", 51.5, C.critical], ["after", 92.0, C.sage]];
  const out = data.map(([label, v, fill], i) => {
    const h = v * 1.15;
    const x = 760 + i * 70;
    return rr(x, 668 - h, 46, h, 8, fill) + t(x + 23, 660 - h, v.toFixed(1), 16, C.ink, { weight: 900 }) + t(x + 23, 690, label, 14, C.sage, { weight: 700 });
  });
  const words = t(990, 596, "a network-wide drop", 24, C.ink, { anchor: "start", weight: 900 }) + t(990, 624, "PSCell change success, %", 17, C.sage, { anchor: "start", weight: 700 });
  return out.join("") + words;
}

export const exams = {
  id: "scene-9",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: paper(blob(670, 300, 640, 220, C.surface3, 0, 0.7), blob(670, 640, 640, 110, C.tint, 0, 0.7)) },
    { id: "e1", svg: fidelity() + caption(X[0], "Faithful?", "shapes and correlations match", "KS distance < 0.10") },
    { id: "e2", svg: utility() + caption(X[1], "Useful?", "train on fake, test on real", "F1 within 5 points") },
    { id: "e3", svg: detect() + caption(X[2], "Fools a judge?", "a classifier tries to tell", "AUC ≤ 0.60") },
    { id: "e4", svg: privacy() + caption(X[3], "Private?", "no fake row copies a real one", "farther than hold-out rows") },
    { id: "evidence", svg: t(60, 530, "WHAT THE SOURCES ALREADY SHOW", 16, C.jade, { anchor: "start", weight: 900, spacing: 2 }) + stamp(470, 524, "REPORTED", C.sage, -4, 12) + donut() + bars() },
  ],
};
// Scene 9: the four planned exams for synthetic data, each stamped not run yet, and two facts the sources report.
