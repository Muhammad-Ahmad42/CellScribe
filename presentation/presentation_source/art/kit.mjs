import { F } from "../lib/theme.mjs";

const num = (value) => Math.round(value * 100) / 100;

export function rr(x, y, w, h, r, fill, extra = "") {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
}

export function circ(cx, cy, r, fill, extra = "") {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
}

export function seg(x1, y1, x2, y2, stroke, width, extra = "") {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
}

export function stroke(d, colour, width, extra = "") {
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
}

export function shape(d, fill, extra = "") {
  return `<path d="${d}" fill="${fill}" ${extra}/>`;
}

export function at(x, y, inner, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">${inner}</g>`;
}

export function label(x, y, value, size, fill, extra = "") {
  return `<text x="${x}" y="${y}" font-family="${F.art}" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
}

export function sub(base, script) {
  return `${base}<tspan dy="0.3em" font-size="0.72em">${script}</tspan><tspan dy="-0.3em"></tspan>`;
}

export function centre(x, y, value, size, fill, weight = 400) {
  return label(x, y, value, size, fill, `text-anchor="middle" font-weight="${weight}"`);
}

function head(x, y, angle, size, colour) {
  const wing = 0.45;
  const a = [x - size * Math.cos(angle - wing), y - size * Math.sin(angle - wing)];
  const b = [x - size * Math.cos(angle + wing), y - size * Math.sin(angle + wing)];
  return `<polygon points="${num(x)},${num(y)} ${num(a[0])},${num(a[1])} ${num(b[0])},${num(b[1])}" fill="${colour}"/>`;
}

export function arrow(x1, y1, x2, y2, colour, width = 4, dash = "") {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = width * 3.4;
  const ex = x2 - size * 0.7 * Math.cos(angle);
  const ey = y2 - size * 0.7 * Math.sin(angle);
  const dashed = dash ? `stroke-dasharray="${dash}"` : "";
  return seg(x1, y1, num(ex), num(ey), colour, width, dashed) + head(x2, y2, angle, size, colour);
}

export function curve(x1, y1, cx, cy, x2, y2, colour, width = 4, dash = "") {
  const angle = Math.atan2(y2 - cy, x2 - cx);
  const size = width * 3.4;
  const ex = num(x2 - size * 0.7 * Math.cos(angle));
  const ey = num(y2 - size * 0.7 * Math.sin(angle));
  const dashed = dash ? `stroke-dasharray="${dash}"` : "";
  return stroke(`M${x1} ${y1} Q${cx} ${cy} ${ex} ${ey}`, colour, width, dashed) + head(x2, y2, angle, size, colour);
}

export function sparkle(cx, cy, r, fill) {
  const k = r * 0.24;
  const d = `M${cx} ${cy - r} L${cx + k} ${cy - k} L${cx + r} ${cy} L${cx + k} ${cy + k} L${cx} ${cy + r} L${cx - k} ${cy + k} L${cx - r} ${cy} L${cx - k} ${cy - k} Z`;
  return shape(d, fill);
}
// Small SVG building blocks shared by every illustration: shapes, arrows, curves and labels.
