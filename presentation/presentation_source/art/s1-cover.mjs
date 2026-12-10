import { C, ROLE } from "../lib/theme.mjs";
import { discBot, genBot } from "./bots.mjs";
import { at, rr, sparkle } from "./kit.mjs";
import { tower } from "./parts.mjs";
import { DEFS, H, W, night, pill, t } from "./scene.mjs";
import { sheet, vault } from "./props.mjs";

function skyline() {
  const blocks = [[640, 120], [700, 170], [770, 90], [830, 200], [900, 140], [960, 230], [1040, 110], [1110, 180], [1180, 130], [1250, 210]];
  return blocks.map(([x, h], i) => rr(x, 612 - h, 64, h + 10, 6, "#0C1D18", `opacity="${0.8 + (i % 2) * 0.2}"`)).join("");
}

function background() {
  const moon = `<circle cx="1190" cy="104" r="36" fill="${C.pearl}" opacity="0.9"/>`;
  const glow = `<circle cx="760" cy="430" r="330" fill="url(#glow)"/>`;
  const hills = `<path d="M0 640 Q300 560 640 610 Q960 660 1333 590 L1333 750 L0 750 Z" fill="#0F241D"/><path d="M0 690 Q420 640 820 680 Q1100 705 1333 670 L1333 750 L0 750 Z" fill="#12302A"/>`;
  const towers = at(70, 470, tower("#2E4A40", "#1F7A5A"), 0.9) + at(240, 515, tower("#2E4A40", "#1F7A5A"), 0.62) + at(420, 540, tower("#2E4A40", "#1F7A5A"), 0.45);
  return night() + moon + glow + skyline() + towers + hills;
}

function flight() {
  const papers = [[700, 160, -14, 0.55], [880, 100, 8, 0.48], [1040, 190, -6, 0.42]];
  const sheets = papers.map(([x, y, tilt, s]) => at(x, y, sheet(ROLE.gen, { fake: true, tilt }), s)).join("");
  const trail = sparkle(820, 250, 12, C.genMid) + sparkle(980, 170, 9, C.genMid) + sparkle(660, 280, 8, C.genMid);
  return sheets + trail + t(940, 60, "only synthetic cell-days fly out", 22, C.genMid, { weight: 700 });
}

export const cover = {
  id: "scene-1",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: background() },
    { id: "vault", svg: at(1010, 352, vault(), 0.86) + pill(1139, 330, "operator KPI data", C.white, C.ink, 18) },
    { id: "gen", svg: at(560, 330, genBot(), 1.02) },
    { id: "disc", svg: at(800, 360, discBot(), 0.92) },
    { id: "fly", svg: flight() },
  ],
};
// Scene 1, the cover: a night city, the operator's locked vault, the two robots, and synthetic sheets flying out.
