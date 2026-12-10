import { C, ROLE } from "../lib/theme.mjs";
import { discBot, genBot } from "./bots.mjs";
import { arrow, at, circ, curve } from "./kit.mjs";
import { dice, gauge, pile } from "./props.mjs";
import { DEFS, H, W, blob, paper, pill, t } from "./scene.mjs";

function noise() {
  const cubes = at(28, 268, dice(), 1.0) + t(95, 388, "random noise z", 20, C.sage);
  const cls = pill(95, 440, "fault class c", C.surface3, C.sage, 18);
  return cubes + cls + arrow(168, 320, 222, 372, C.sage, 5) + arrow(170, 440, 222, 420, C.sage, 5, "8 6");
}

function forger() {
  return at(220, 236, genBot(), 1.0) + t(340, 186, "G · the forger", 28, C.genDark, { weight: 900 }) + t(340, 212, "turns noise into fake rows", 18, C.sage, { weight: 600 });
}

function fakes() {
  return arrow(470, 384, 540, 384, C.gen, 6) + at(552, 300, pile(ROLE.gen, true), 0.75) + t(628, 462, "fake cell-days", 21, C.gen);
}

function reals() {
  return at(1086, 112, pile(ROLE.real, false), 0.66) + t(1160, 262, "real cell-days x", 20, C.jade) + arrow(1084, 196, 968, 286, C.emerald, 6);
}

function inspector() {
  return arrow(712, 384, 764, 384, C.gen, 6) + at(760, 236, discBot(), 1.0) + t(880, 186, "D · the inspector", 28, C.discDark, { weight: 900 }) + t(880, 212, "says real or fake", 18, C.sage, { weight: 600 });
}

function feedback() {
  return curve(1150, 508, 780, 760, 372, 540, C.disc, 6, "14 10") + t(770, 682, "every mistake teaches both robots", 22, C.discDark);
}

export const game = {
  id: "scene-3",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: paper(blob(330, 420, 260, 240, C.genSoft, 0, 0.8), blob(900, 420, 280, 250, C.discSoft, 6, 0.8), blob(1170, 200, 150, 120, C.tint)) },
    { id: "trav", svg: circ(95, 312, 12, C.gen) },
    { id: "noise", svg: noise() },
    { id: "gen", svg: forger() },
    { id: "fake", svg: fakes() },
    { id: "real", svg: reals() },
    { id: "disc", svg: inspector() },
    { id: "verdict", svg: at(1088, 330, gauge(132), 0.92) },
    { id: "fb", svg: feedback() },
  ],
};
// Scene 3: the adversarial game, with the Generator as forger and the Discriminator as inspector.
