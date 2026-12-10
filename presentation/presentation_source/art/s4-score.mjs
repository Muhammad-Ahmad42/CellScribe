import { C, F } from "../lib/theme.mjs";
import { circ, rr, seg } from "./kit.mjs";
import { DEFS, H, W, blob, paper, stamp, t } from "./scene.mjs";

const CAST = [
  ["G", C.gen, C.genSoft, ["Generator"]],
  ["D", C.disc, C.discSoft, ["Discriminator"]],
  ["x", C.jade, C.tint, ["a real", "cell-day"]],
  ["z", C.sage, C.surface3, ["random", "noise"]],
  ["p<tspan font-size='22' dy='8'>data</tspan>", C.jade, C.tint, ["how real data", "is spread"]],
  ["p<tspan font-size='22' dy='8'>z</tspan>", C.sage, C.surface3, ["how noise", "is spread"]],
  ["𝔼", C.ink, C.surface3, ["average over", "a batch"]],
  ["log", C.ink, C.surface3, ["natural", "logarithm"]],
];

function token(index) {
  const [glyph, colour, soft, words] = CAST[index];
  const cx = 110 + (index % 4) * 152;
  const cy = 400 + Math.floor(index / 4) * 170;
  const disc = circ(cx, cy, 50, soft, 'filter="url(#lift)"');
  const mark = `<text x="${cx}" y="${cy + 16}" font-family="${F.math}" font-size="${glyph === "log" ? 34 : 50}" font-style="italic" fill="${colour}" text-anchor="middle">${glyph}</text>`;
  const caption = words.map((w, i) => t(cx, cy + 82 + i * 21, w, 17, C.ink, { weight: 700 })).join("");
  return disc + mark + caption;
}

function cast() {
  return t(58, 322, "THE CAST", 18, C.jade, { anchor: "start", weight: 900, spacing: 2 }) + CAST.map((_, i) => token(i)).join("");
}

function chip(x, value, fill) {
  return rr(x, 372, 84, 44, 22, fill) + t(x + 42, 402, value, 22, C.white, { weight: 900 });
}

function board() {
  const frame = rr(690, 300, 600, 400, 30, C.ink, 'filter="url(#soft)"');
  const title = t(724, 346, "ROUND 1", 20, C.mint, { anchor: "start", weight: 900, spacing: 2 }) + t(850, 346, "D's guesses on two real and two fake rows", 16, C.mist, { anchor: "start", weight: 600 });
  const chips = chip(724, "0.80", C.emerald) + chip(818, "0.90", C.emerald) + chip(940, "0.30", C.gen) + chip(1034, "0.20", C.gen);
  return frame + title + chips + stamp(1210, 396, "ILLUSTRATIVE", C.discMid, 8, 12);
}

function score(y, label, work, value, colour = C.white, size = 30) {
  return t(724, y, label, 19, C.mist, { anchor: "start", weight: 800 }) + t(860, y, work, 17, C.mist, { anchor: "start", weight: 500, font: F.math }) + t(1262, y + 2, value, size, colour, { anchor: "end", weight: 900 });
}

export const scoreboard = {
  id: "scene-4",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: paper(blob(330, 520, 330, 220, C.surface3, 0, 0.8), blob(1010, 520, 360, 250, C.genSoft, -4, 0.5)) },
    { id: "cast", svg: cast() },
    { id: "board", svg: board() },
    { id: "r1", svg: score(470, "real term", "½(ln 0.80 + ln 0.90)", "−0.164", C.mint) },
    { id: "r2", svg: score(522, "fake term", "½(ln 0.70 + ln 0.80)", "−0.290", C.genMid) },
    { id: "r3", svg: seg(724, 548, 1262, 548, C.mossLine, 2) + score(590, "score V", "real + fake", "−0.454", C.white, 38) },
    { id: "r4", svg: score(640, "perfect fake", "2 ln 0.5 = −log 4", "−1.386", C.discMid) },
    { id: "r5", svg: score(684, "losses", "L_D = −V,  L_G = −½ ln(0.3 · 0.2)", "0.454 · 1.407", C.white, 22) },
  ],
};
// Scene 4: the symbols of the GAN objective as a cast of characters, and a worked mini-batch as a scoreboard.
