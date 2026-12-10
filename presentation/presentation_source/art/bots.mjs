import { C, ROLE } from "../lib/theme.mjs";
import { circ, label, rr, seg, sparkle, stroke } from "./kit.mjs";

export const BOT = { w: 270, h: 284 };
export const HEAD = { w: 160, h: 140 };

function antenna(p) {
  const arcs = stroke("M103 5 Q96 14 103 23", p.mid, 3) + stroke("M137 5 Q144 14 137 23", p.mid, 3);
  return seg(120, 44, 120, 22, p.dark, 5) + circ(120, 14, 8, p.mid) + arcs;
}

function skull(p) {
  const ears = rr(46, 74, 14, 30, 7, p.dark) + rr(180, 74, 14, 30, 7, p.dark);
  return ears + rr(58, 42, 124, 92, 30, p.main) + rr(74, 60, 92, 52, 22, C.night);
}

function genFace(p) {
  const eyes = circ(101, 84, 9, p.mid) + circ(139, 84, 9, p.mid) + circ(104, 81, 3, C.white) + circ(142, 81, 3, C.white);
  return eyes + stroke("M106 99 Q120 108 134 99", p.mid, 3.5);
}

function discFace(p) {
  const lens = circ(140, 84, 14, "none", `stroke="${p.mid}" stroke-width="4"`) + circ(140, 84, 6, p.mid);
  const brow = seg(91, 73, 110, 76, p.mid, 3.5);
  return circ(101, 86, 7, p.mid) + lens + brow + seg(108, 103, 132, 103, p.mid, 3.5);
}

function torso(p, letter) {
  const neck = rr(104, 132, 32, 14, 4, p.dark);
  const body = rr(50, 142, 140, 100, 30, p.main);
  const panel = rr(82, 160, 76, 52, 14, p.soft);
  const mark = label(120, 199, letter, 38, p.dark, 'font-weight="700" text-anchor="middle"');
  const dots = circ(104, 226, 3.5, p.mid) + circ(120, 226, 3.5, p.mid) + circ(136, 226, 3.5, p.mid);
  return neck + body + panel + mark + dots;
}

function legs(p) {
  const upper = rr(84, 236, 28, 28, 9, p.dark) + rr(128, 236, 28, 28, 9, p.dark);
  return upper + rr(76, 256, 40, 14, 7, p.dark) + rr(124, 256, 40, 14, 7, p.dark);
}

function arms(p) {
  const rest = stroke("M56 170 Q30 190 34 222", p.dark, 16) + circ(34, 224, 11, p.mid);
  const raised = stroke("M184 170 Q214 164 216 132", p.dark, 16) + circ(216, 130, 11, p.mid);
  return rest + raised;
}

function genTool(p) {
  return seg(216, 130, 232, 100, p.main, 6) + sparkle(238, 86, 15, p.mid) + sparkle(256, 112, 7, p.mid) + sparkle(214, 84, 6, p.mid);
}

function discTool(p) {
  const glass = circ(238, 90, 20, C.white, `fill-opacity="0.35" stroke="${p.dark}" stroke-width="7"`);
  return seg(216, 130, 227, 109, p.dark, 8) + glass + stroke("M229 82 Q236 76 244 80", p.mid, 3);
}

function shadow() {
  return `<ellipse cx="120" cy="274" rx="76" ry="6" fill="${C.ink}" opacity="0.12"/>`;
}

function body(p, face, tool, letter) {
  return [shadow(), arms(p), tool, legs(p), torso(p, letter), antenna(p), skull(p), face].join("");
}

export function genBot() {
  return body(ROLE.gen, genFace(ROLE.gen), genTool(ROLE.gen), "G");
}

export function discBot() {
  return body(ROLE.disc, discFace(ROLE.disc), discTool(ROLE.disc), "D");
}

export function genHead() {
  return `<g transform="translate(-40 0)">${antenna(ROLE.gen)}${skull(ROLE.gen)}${genFace(ROLE.gen)}</g>`;
}

export function discHead() {
  return `<g transform="translate(-40 0)">${antenna(ROLE.disc)}${skull(ROLE.disc)}${discFace(ROLE.disc)}</g>`;
}
// The two characters of the deck: the Generator (violet, makes rows) and the Discriminator (amber, inspects rows).
