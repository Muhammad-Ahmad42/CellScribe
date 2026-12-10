import { C, F } from "../lib/theme.mjs";
import { rr } from "./kit.mjs";

export const W = 1333;
export const H = 750;

export const DEFS = `
  <filter id="soft" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="${C.ink}" flood-opacity="0.14"/></filter>
  <filter id="lift" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="${C.ink}" flood-opacity="0.18"/></filter>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.night}"/><stop offset="1" stop-color="#0E2A20"/></linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${C.emerald}" stop-opacity="0.35"/><stop offset="1" stop-color="${C.emerald}" stop-opacity="0"/></radialGradient>
  <radialGradient id="violetGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${C.gen}" stop-opacity="0.35"/><stop offset="1" stop-color="${C.gen}" stop-opacity="0"/></radialGradient>
`;

export function blob(cx, cy, rx, ry, fill, tilt = 0, opacity = 1) {
  const k = 0.56;
  const d = `M${cx - rx} ${cy} C${cx - rx} ${cy - ry * k * 1.2} ${cx - rx * k} ${cy - ry} ${cx} ${cy - ry * 0.96} C${cx + rx * k * 1.1} ${cy - ry} ${cx + rx} ${cy - ry * k} ${cx + rx * 0.98} ${cy + ry * 0.05} C${cx + rx} ${cy + ry * k} ${cx + rx * k} ${cy + ry} ${cx - rx * 0.05} ${cy + ry * 0.98} C${cx - rx * k * 1.2} ${cy + ry} ${cx - rx} ${cy + ry * k} ${cx - rx} ${cy} Z`;
  return `<path d="${d}" fill="${fill}" opacity="${opacity}" transform="rotate(${tilt} ${cx} ${cy})"/>`;
}

export function paper(...blobs) {
  return `<rect width="${W}" height="${H}" fill="#FAFCFB"/>${blobs.join("")}`;
}

export function shadow(cx, cy, rx, opacity = 0.1) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.12}" fill="${C.ink}" opacity="${opacity}"/>`;
}

export function t(x, y, value, size, fill, o = {}) {
  const anchor = o.anchor ?? "middle";
  const extra = `${o.italic ? 'font-style="italic"' : ""} ${o.rotate ? `transform="rotate(${o.rotate} ${x} ${y})"` : ""} ${o.spacing ? `letter-spacing="${o.spacing}"` : ""}`;
  return `<text x="${x}" y="${y}" font-family="${o.font ?? F.toon}" font-size="${size}" font-weight="${o.weight ?? 800}" fill="${fill}" text-anchor="${anchor}" ${extra}>${value}</text>`;
}

export function lines(x, y, values, size, fill, o = {}) {
  const gap = o.gap ?? size * 1.22;
  return values.map((value, index) => t(x, y + index * gap, value, size, fill, o)).join("");
}

export function pill(cx, cy, label, fill, colour, size = 20, pad = 18) {
  const w = label.replace(/<[^>]+>/g, "").length * size * 0.56 + pad * 2;
  const h = size * 1.9;
  return rr(cx - w / 2, cy - h / 2, w, h, h / 2, fill, 'filter="url(#lift)"') + t(cx, cy + size * 0.36, label, size, colour);
}

export function stamp(cx, cy, label, colour, rotate = -8, size = 18) {
  const w = label.length * size * 0.66 + 34;
  const h = size * 2.1;
  const frame = rr(cx - w / 2, cy - h / 2, w, h, 8, "none", `stroke="${colour}" stroke-width="3.5"`);
  const inner = rr(cx - w / 2 + 5, cy - h / 2 + 5, w - 10, h - 10, 5, "none", `stroke="${colour}" stroke-width="1.5"`);
  const word = t(cx, cy + size * 0.36, label, size, colour, { weight: 900, spacing: 2 });
  return `<g transform="rotate(${rotate} ${cx} ${cy})" opacity="0.92">${frame}${inner}${word}</g>`;
}

export function bubble(x, y, w, h, tail, fill = C.white) {
  const [tx, ty] = tail;
  const base = Math.min(Math.max(tx, x + 40), x + w - 40);
  const pointer = `<path d="M${base - 22} ${y + h - 2} L${tx} ${ty} L${base + 22} ${y + h - 2} Z" fill="${fill}"/>`;
  return `<g filter="url(#soft)">${rr(x, y, w, h, 28, fill)}${pointer}</g>`;
}

export function cloud(x, y, w, h, fill = C.white) {
  const bumps = [];
  const n = Math.max(4, Math.round(w / 90));
  for (let i = 0; i < n; i += 1) {
    const cx = x + (w * (i + 0.5)) / n;
    bumps.push(`<circle cx="${cx}" cy="${y + 22}" r="${w / n / 1.6}"/>`, `<circle cx="${cx}" cy="${y + h - 22}" r="${w / n / 1.6}"/>`);
  }
  for (const cy of [y + h * 0.35, y + h * 0.65]) bumps.push(`<circle cx="${x + 18}" cy="${cy}" r="${h * 0.22}"/>`, `<circle cx="${x + w - 18}" cy="${cy}" r="${h * 0.22}"/>`);
  return `<g fill="${fill}" filter="url(#soft)">${rr(x, y + 10, w, h - 20, 30, fill)}${bumps.join("")}</g>`;
}

export function dots(x, y, colour, count = 3) {
  return Array.from({ length: count }, (_, i) => `<circle cx="${x - i * 22}" cy="${y + i * 20}" r="${10 - i * 3}" fill="${colour}" filter="url(#lift)"/>`).join("");
}

export function night() {
  const stars = Array.from({ length: 70 }, (_, i) => {
    const x = (i * 197) % W;
    const y = (i * 89) % 380;
    return `<circle cx="${x}" cy="${y}" r="${(i % 3) * 0.7 + 0.8}" fill="${C.pearl}" opacity="${0.25 + (i % 5) * 0.12}"/>`;
  });
  return `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars.join("")}`;
}
// Scene building blocks: backgrounds, blobs, friendly labels, stickers, rubber stamps, speech bubbles and thought clouds.
