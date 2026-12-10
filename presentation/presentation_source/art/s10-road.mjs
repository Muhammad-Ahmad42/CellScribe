import { C } from "../lib/theme.mjs";
import { discBot, genBot } from "./bots.mjs";
import { at, rr } from "./kit.mjs";
import { dial } from "./parts.mjs";
import { flag } from "./props.mjs";
import { DEFS, H, W, night, t } from "./scene.mjs";

const ROAD = "M40 760 C 260 640, 300 560, 470 520 S 700 470, 760 400 S 900 300, 1010 280";

function road() {
  const hills = `<path d="M0 560 Q400 470 800 520 Q1100 560 1333 480 L1333 750 L0 750 Z" fill="#0F241D"/>`;
  return night() + hills + `<path d="${ROAD}" fill="none" stroke="#1F3A31" stroke-width="70" stroke-linecap="round"/>` + `<path d="${ROAD}" fill="none" stroke="${C.mint}" stroke-width="4" stroke-dasharray="18 16" opacity="0.7"/>`;
}

function milestone(x, y, colour, mark, words, tick) {
  return at(x, y - 150, flag(colour, mark, tick), 0.9) + words.map((w, i) => t(x + 54, y - 186 + i * 22, w, 18, C.pearl, { weight: i === 0 ? 900 : 600 })).join("");
}

function hole(x, y, label) {
  const pit = `<ellipse cx="${x}" cy="${y}" rx="30" ry="11" fill="#050B09"/>`;
  const sign = rr(x - 70, y - 30, 26, 26, 4, C.discMid, `transform="rotate(45 ${x - 57} ${y - 17})"`) + t(x - 57, y - 10, "!", 18, C.night, { weight: 900 });
  return pit + sign + t(x, y + 34, label, 15, C.discMid, { weight: 800 });
}

function team() {
  const gauge = at(1108, 150, dial(C.pearl, C.mint, [85, 24]), 0.7) + t(1168, 262, "D(x) = ½", 24, C.white, { weight: 800, italic: true });
  return at(1010, 300, genBot(), 0.6) + at(1165, 300, discBot(), 0.6) + gauge;
}

export const roadAhead = {
  id: "scene-10",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: road() },
    { id: "m1", svg: milestone(150, 690, C.emerald, "", ["today", "design done"], true) },
    { id: "m2", svg: milestone(420, 548, C.gen, "M1", ["workbook +", "first training"], false) },
    { id: "m3", svg: milestone(640, 470, C.genDark, "M2", ["hourly data,", "network episodes"], false) },
    { id: "m4", svg: milestone(860, 360, C.disc, "M3", ["paper, pilot", "and demos"], false) },
    { id: "holes", svg: hole(300, 618, "no training yet") + hole(540, 512, "only ≈ 9,900 rows") + hole(740, 432, "rows are independent") + hole(905, 318, "synthetic ≠ private") },
    { id: "team", svg: team() },
  ],
};
// Scene 10: the road ahead with milestones, limitations as potholes, and the two robots at the D(x) = 1/2 finish.
