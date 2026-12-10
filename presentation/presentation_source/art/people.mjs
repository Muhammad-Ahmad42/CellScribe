import { C } from "../lib/theme.mjs";
import { circ, rr, stroke } from "./kit.mjs";

const SKIN = "#C98B5E";
const SKIN_DARK = "#A86F47";
const SHIRT = "#2F5D8C";
const HAT = "#F2B705";

function head(worried) {
  const face = circ(100, 92, 46, SKIN) + circ(56, 96, 9, SKIN_DARK) + circ(144, 96, 9, SKIN_DARK);
  const eyes = circ(84, 96, 5.5, C.ink) + circ(116, 96, 5.5, C.ink);
  const brows = worried ? stroke("M74 84 L92 77", C.ink, 4) + stroke("M126 84 L108 77", C.ink, 4) : stroke("M76 82 Q84 78 92 82", C.ink, 4) + stroke("M108 82 Q116 78 124 82", C.ink, 4);
  const mouth = worried ? stroke("M88 120 Q100 112 112 120", C.ink, 4) : stroke("M86 114 Q100 126 114 114", C.ink, 4);
  const hat = `<path d="M50 74 Q52 30 100 28 Q148 30 150 74 Z" fill="${HAT}"/>` + rr(40, 68, 120, 14, 7, "#D9A204") + rr(94, 26, 12, 44, 6, "#D9A204");
  return face + eyes + brows + mouth + hat;
}

function body() {
  const torso = `<path d="M40 250 Q40 150 100 146 Q160 150 160 250 Z" fill="${SHIRT}"/>`;
  const vest = `<path d="M62 250 L70 168 L100 190 L130 168 L138 250 Z" fill="#F28C28"/>` + rr(66, 205, 68, 8, 4, "#FDE68A") + rr(66, 225, 68, 8, 4, "#FDE68A");
  return torso + vest;
}

export function engineer(worried = true) {
  const sweat = worried ? `<path d="M160 64 Q170 80 160 88 Q150 80 160 64 Z" fill="#7DD3FC"/>` : "";
  const arm = stroke("M150 190 Q190 210 200 240", SHIRT, 22) + circ(202, 244, 13, SKIN);
  return `<ellipse cx="100" cy="254" rx="80" ry="9" fill="${C.ink}" opacity="0.12"/>` + body() + arm + head(worried) + sweat;
}
// The RF engineer character: hard hat, safety vest, worried or happy face.
