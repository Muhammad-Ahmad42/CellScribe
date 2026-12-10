import { C, ROLE } from "../lib/theme.mjs";
import { discBot, genBot } from "./bots.mjs";
import { arrow, at, rr } from "./kit.mjs";
import { sheet } from "./props.mjs";
import { DEFS, H, W, blob, cloud, dots, paper, stamp, t } from "./scene.mjs";

function brick(x, y, w, label, fill, colour = C.white) {
  return rr(x, y, w, 54, 16, fill, 'filter="url(#lift)"') + t(x + w / 2, y + 35, label, 19, colour, { weight: 800 });
}

function stack(x, title, titleColour, bricks, top) {
  const parts = [t(x + 170, 214, title, 24, titleColour, { weight: 900 })];
  parts.push(...top);
  bricks.forEach(([label, fill, colour], i) => parts.push(brick(x, 318 + i * 66, 340, label, fill, colour)));
  const ups = [0, 1, 2].map((i) => t(x + 170, 312 + i * 66, "▲", 12, titleColour));
  return parts.join("") + ups.join("");
}

function genMind() {
  const top = [brick(270, 240, 166, "values · tanh", C.gen), brick(444, 240, 166, "missing? · sigmoid", C.genDark)];
  const body = stack(270, "Generator G(z | c)", C.genDark, [["256 · BatchNorm · ReLU", C.gen], ["256 · BatchNorm · ReLU", C.gen], ["noise 128 + class 4", C.genMid, C.genDark]], top);
  return dots(225, 420, C.white) + cloud(240, 160, 400, 400) + body;
}

function discMind() {
  const top = [brick(722, 240, 340, "1 · sigmoid → real?", C.discDark)];
  const body = stack(722, "Discriminator D(x | c)", C.discDark, [["256 · LeakyReLU · Dropout", C.disc], ["256 · LeakyReLU · Dropout", C.disc], ["cell-day row + class 4", C.discMid, C.ink]], top);
  return dots(1120, 420, C.white) + cloud(692, 160, 400, 400) + body;
}

function goals() {
  const g = t(440, 616, "goal: make −log D(x̃) small", 19, C.genDark, { weight: 800 });
  const d = t(892, 616, "goal: make −log D(x) − log(1 − D(x̃)) small", 19, C.discDark, { weight: 800 });
  return g + d;
}

function handoff() {
  return at(556, 640, sheet(ROLE.gen, { fake: true, tilt: -6 }), 0.34) + arrow(636, 672, 836, 672, C.gen, 6) + t(736, 662, "fake row x̃", 18, C.gen);
}

export const brains = {
  id: "scene-5",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: paper(blob(300, 470, 300, 260, C.genSoft, 0, 0.75), blob(1030, 470, 300, 260, C.discSoft, 0, 0.75)) },
    { id: "gmind", svg: genMind() },
    { id: "dmind", svg: discMind() },
    { id: "gen", svg: at(0, 432, genBot(), 0.95) },
    { id: "disc", svg: at(1080, 432, discBot(), 0.95) },
    { id: "hand", svg: handoff() },
    { id: "goals", svg: goals() + stamp(1205, 86, "PROPOSED", C.genDark, -6, 15) },
  ],
};
// Scene 5: the proposed layers drawn as bricks inside each robot's thought cloud, with the fake row passed from G to D.
