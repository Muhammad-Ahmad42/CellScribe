import { C, ROLE } from "../lib/theme.mjs";
import { genHead } from "./bots.mjs";
import { at, circ, rr, seg } from "./kit.mjs";
import { sheet } from "./props.mjs";
import { DEFS, H, W, blob, paper, stamp, t } from "./scene.mjs";

const GROUND = 560;

function name(x, y, title, tech) {
  return t(x, y, title, 22, C.ink, { weight: 900 }) + t(x, y + 24, tech, 16, C.sage, { weight: 700 });
}

function windows(x, y, cols, rows, fill) {
  const out = [];
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) out.push(rr(x + c * 34, y + r * 40, 22, 26, 4, fill));
  return out.join("");
}

function webApp() {
  const body = rr(50, 400, 160, GROUND - 400, 10, "#7FB3D5") + `<path d="M36 404 L130 330 L224 404 Z" fill="#2F5D8C"/>`;
  const screen = rr(84, 430, 92, 64, 8, C.white) + rr(92, 440, 76, 10, 4, C.emerald) + rr(92, 458, 50, 8, 4, C.surface3) + rr(68, 510, 34, 50, 6, "#2F5D8C");
  return body + screen + name(130, 300, "Web app", "Next.js · React");
}

function api() {
  const tower = rr(250, 340, 120, GROUND - 340, 10, "#9DB2A9") + rr(240, 330, 140, 22, 6, "#4E6159") + windows(268, 370, 3, 3, C.white) + rr(290, 500, 40, 60, 20, "#4E6159");
  return tower + name(310, 284, "API", "FastAPI");
}

function factory() {
  const roof = `<path d="M410 380 L470 340 L470 380 L530 340 L530 380 L590 340 L590 380 L650 340 L650 380 L710 340 L710 380 Z" fill="#B45309"/>`;
  const chimneys = rr(740, 300, 28, 90, 6, "#92400E") + rr(780, 320, 28, 70, 6, "#92400E") + circ(754, 280, 16, "#D6E2DC") + circ(774, 258, 22, "#E4ECE8");
  const hall = rr(400, 380, 420, GROUND - 380, 10, "#E8C9A6") + windows(420, 410, 3, 1, "#FFF7ED") + rr(420, 470, 120, 90, 8, "#C9A27E");
  const bay = rr(570, 400, 230, 160, 18, C.gen, 'filter="url(#soft)"') + `<circle cx="685" cy="470" r="90" fill="url(#violetGlow)"/>` + at(633, 418, genHead(), 0.62);
  const label = t(685, 542, "KPI-GAN machine", 17, C.white, { weight: 900 });
  return hall + roof + chimneys + bay + label + name(610, 250, "Workers", "Polars · scikit-learn · PyTorch on CPU");
}

function warehouse() {
  const tank = (x) => rr(x, 430, 54, 130, 27, "#7C948A") + `<ellipse cx="${x + 27}" cy="432" rx="27" ry="10" fill="#A9BDB4"/>`;
  return tank(860) + tank(922) + tank(984) + name(948, 384, "PostgreSQL 18", "data and job queue");
}

function booth() {
  const key = circ(1088, 470, 12, "none", `stroke="${C.disc}" stroke-width="6"`) + seg(1100, 470, 1124, 470, C.disc, 6) + seg(1118, 470, 1118, 480, C.disc, 5);
  return rr(1062, 440, 80, GROUND - 440, 10, "#D6E2DC") + rr(1052, 430, 100, 18, 6, "#4E6159") + key + name(1102, 384, "Keycloak", "sign-in");
}

function road() {
  const strip = rr(0, GROUND, W, 90, 0, "#5B6B64") + seg(0, GROUND + 45, W, GROUND + 45, C.white, 4, 'stroke-dasharray="26 20"');
  return `<path d="M0 ${GROUND} L${W} ${GROUND} L${W} ${H} L0 ${H} Z" fill="#CFE3D6"/>` + strip;
}

function truck() {
  const cargo = rr(0, 0, 150, 76, 12, C.gen) + at(14, 8, sheet(ROLE.gen, { fake: true }), 0.35) + at(76, 10, sheet(ROLE.gen, { fake: true, tilt: 8 }), 0.33);
  const cab = rr(152, 22, 56, 54, 12, C.genDark) + rr(166, 30, 30, 20, 5, "#DDD6FE");
  const wheels = circ(36, 82, 15, C.ink) + circ(120, 82, 15, C.ink) + circ(184, 82, 15, C.ink);
  return `<g transform="translate(830 548)" filter="url(#lift)">${cargo}${cab}${wheels}</g>`;
}

function signpost() {
  const board = (y, label, fill) => `<path d="M1176 ${y} L1316 ${y} L1330 ${y + 21} L1316 ${y + 42} L1176 ${y + 42} Z" fill="${fill}" filter="url(#lift)"/>` + t(1250, y + 27, label, 15, C.white, { weight: 900 });
  return rr(1186, 290, 10, GROUND - 290 + 10, 4, "#4E6159") + board(300, "screens · fixtures", C.gen) + board(356, "CI golden set", C.genDark) + board(412, "staging · demos", C.gen);
}

export const city = {
  id: "scene-7",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: paper(blob(300, 220, 260, 120, C.tint, 0, 0.6), blob(1000, 200, 300, 110, C.genSoft, 0, 0.5), `<circle cx="1220" cy="150" r="44" fill="${C.discMid}" opacity="0.8"/>`) + road() },
    { id: "front", svg: webApp() + api() },
    { id: "back", svg: warehouse() + booth() },
    { id: "factory", svg: factory() },
    { id: "deliver", svg: truck() + signpost() },
    { id: "stamps", svg: stamp(1110, 690, "PLANNED · NOT BUILT", C.sage, -4, 13) + stamp(1250, 240, "PROPOSED", C.genDark, 8, 13) },
  ],
};
// Scene 7: CellScribe's planned architecture as a small city, with the KPI-GAN machine in the workers' factory.
