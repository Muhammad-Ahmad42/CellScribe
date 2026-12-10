import { C } from "../lib/theme.mjs";
import { circ, rr, seg, stroke } from "./kit.mjs";
import { t } from "./scene.mjs";

export function sheet(role, o = {}) {
  const tilt = o.tilt ?? 0;
  const edge = o.fake ? `stroke="${role.main}" stroke-width="4" stroke-dasharray="10 7"` : "";
  const cells = [0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((c) => rr(18 + c * 46, 44 + r * 22, 40, 13, 4, (r + c) % 3 === 0 ? role.mid : role.soft)));
  const corner = `<path d="M150 0 L170 20 L150 20 Z" fill="${role.mid}"/>`;
  const body = rr(0, 0, 170, 140, 14, C.white, `filter="url(#lift)" ${edge}`) + rr(14, 14, 142, 18, 6, role.main) + cells.join("") + corner;
  return `<g transform="rotate(${tilt} 85 70)">${body}</g>`;
}

export function pile(role, fake, count = 3) {
  const layers = [];
  for (let i = count - 1; i >= 0; i -= 1) layers.push(`<g transform="translate(${i * 16} ${-i * 12})">${sheet(role, { fake, tilt: (i - 1) * 4 })}</g>`);
  return layers.join("");
}

export function dice(colour = C.sage) {
  const face = (x, y, pips, tone) => rr(x, y, 70, 70, 14, tone, 'filter="url(#lift)"') + pips.map(([px, py]) => circ(x + px, y + py, 6.5, colour)).join("");
  return face(0, 20, [[18, 18], [52, 52], [35, 35]], C.white) + face(56, 0, [[18, 18], [52, 18], [18, 52], [52, 52]], C.surface3);
}

export function vault() {
  const body = rr(0, 0, 300, 300, 34, "#3B4A44", 'filter="url(#soft)"') + rr(18, 18, 264, 264, 24, "#4E6159");
  const door = circ(150, 150, 96, "#5F756C") + circ(150, 150, 70, "#6E857B");
  const spokes = [0, 60, 120].map((a) => `<g transform="rotate(${a} 150 150)">${rr(92, 143, 116, 14, 7, "#9DB2A9")}</g>`).join("");
  const hub = circ(150, 150, 22, C.emerald) + circ(150, 150, 9, C.night);
  const hinges = rr(4, 70, 16, 44, 6, "#2A3D36") + rr(4, 186, 16, 44, 6, "#2A3D36");
  const feet = rr(30, 296, 50, 18, 6, "#2A3D36") + rr(220, 296, 50, 18, 6, "#2A3D36");
  return body + door + spokes + hub + hinges + feet;
}

export function padlock(colour = C.emerald, hole = C.night) {
  const shackle = stroke("M22 40 V26 A18 18 0 0 1 58 26 V40", colour, 10);
  return shackle + rr(6, 36, 68, 52, 12, colour, 'filter="url(#lift)"') + circ(40, 58, 7, hole) + seg(40, 62, 40, 74, hole, 6);
}

export function laptop(w, h) {
  const bezel = 18;
  const screen = rr(0, 0, w, h, 22, "#1C2925", 'filter="url(#soft)"') + rr(bezel, bezel, w - bezel * 2, h - bezel * 2, 6, C.white);
  const base = `<path d="M${-60} ${h + 4} L${w + 60} ${h + 4} L${w + 30} ${h + 40} L${-30} ${h + 40} Z" fill="#9DB2A9"/>` + rr(-60, h, w + 120, 12, 6, "#B9C9C1") + rr(w / 2 - 70, h + 2, 140, 8, 4, "#7F918A");
  return screen + base;
}

export function flag(colour, label, tick = false) {
  const pole = rr(0, 0, 8, 150, 4, "#4E6159");
  const cloth = `<path d="M8 6 L120 6 L100 36 L120 66 L8 66 Z" fill="${colour}" filter="url(#lift)"/>`;
  const mark = tick ? stroke("M34 36 L50 52 L84 18", C.white, 9) : t(56, 46, label, 28, C.white, { weight: 900 });
  return pole + cloth + mark + `<ellipse cx="4" cy="150" rx="22" ry="5" fill="${C.ink}" opacity="0.15"/>`;
}

export function gauge(angle, needle = C.ink) {
  const arc = (d, colour) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="26" stroke-linecap="round"/>`;
  const rad = (Math.PI * (180 - angle)) / 180;
  const tip = [110 + 86 * Math.cos(rad), 120 - 86 * Math.sin(rad)];
  const face = arc("M20 120 A90 90 0 0 1 110 30", C.gen) + arc("M110 30 A90 90 0 0 1 200 120", C.emerald);
  return face + seg(110, 120, tip[0], tip[1], needle, 9) + circ(110, 120, 15, needle) + t(28, 162, "fake", 22, C.genDark) + t(192, 162, "real", 22, C.jade);
}

export function curveChart(colour, shift = 0) {
  const pts = Array.from({ length: 21 }, (_, i) => {
    const x = i * 10;
    const y = 90 - 80 * Math.exp(-((x - 100 - shift) ** 2) / 1300);
    return `${x},${y.toFixed(1)}`;
  });
  return `<polyline points="${pts.join(" ")}" fill="none" stroke="${colour}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
}
// Story props: KPI sheets, dice for noise, the operator's vault, a padlock, a laptop, road flags, a verdict gauge and a bell curve.
