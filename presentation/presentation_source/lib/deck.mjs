import { readFileSync } from "node:fs";
import { join } from "node:path";

import { F, K, Z, assetDir } from "./theme.mjs";

export const manifest = JSON.parse(readFileSync(join(assetDir, "manifest.json"), "utf8"));

const EVIDENCE = {
  verified: { label: "VERIFIED IN REPO", fill: K.tint, color: K.jade, line: K.emerald },
  reported: { label: "REPORTED IN SOURCES", fill: K.surface3, color: K.sage, line: K.borderStrong },
  proposed: { label: "PROPOSED", fill: K.white, color: K.genDark, line: K.gen, dash: "dash" },
  illustrative: { label: "ILLUSTRATIVE VALUES", fill: K.discSoft, color: K.discDark, line: K.disc },
  planned: { label: "PLANNED · NOT BUILT YET", fill: K.white, color: K.sage, line: K.sage, dash: "dash" },
};

export function text(slide, value, o) {
  slide.addText(value, {
    x: o.x, y: o.y, w: o.w, h: o.h, margin: o.margin ?? 0, isTextBox: true, fit: "none",
    fontFace: o.font ?? F.body, fontSize: o.size ?? Z.body, color: o.color ?? K.ink,
    bold: o.bold ?? false, italic: o.italic ?? false, align: o.align ?? "left", valign: o.valign ?? "top",
    paraSpaceAfter: o.space ?? 0, lineSpacingMultiple: o.lh ?? 1, charSpacing: o.cs ?? 0, objectName: o.name,
  });
}

function fillOf(o) {
  return o.fill ? { color: o.fill, transparency: o.alpha ?? 0 } : { color: K.white, transparency: 100 };
}

function lineOf(o) {
  return o.line ? { color: o.line, width: o.lw ?? 1, dashType: o.dash ?? "solid" } : { type: "none" };
}

export function box(slide, pres, o) {
  const kind = o.r ? pres.ShapeType.roundRect : pres.ShapeType.rect;
  const shadow = o.shadow ? { type: "outer", color: K.ink, opacity: 0.12, blur: 6, offset: 2, angle: 90 } : undefined;
  slide.addShape(kind, { x: o.x, y: o.y, w: o.w, h: o.h, rectRadius: o.r, fill: fillOf(o), line: lineOf(o), shadow, objectName: o.name });
}

export function card(slide, pres, value, o) {
  slide.addText(value, {
    shape: o.r ? pres.ShapeType.roundRect : pres.ShapeType.rect, rectRadius: o.r,
    x: o.x, y: o.y, w: o.w, h: o.h, fill: fillOf(o), line: lineOf(o), margin: o.margin ?? [8, 8, 8, 8],
    fontFace: o.font ?? F.body, fontSize: o.size ?? Z.small, color: o.color ?? K.ink, bold: o.bold ?? false,
    align: o.align ?? "center", valign: o.valign ?? "middle", lineSpacingMultiple: o.lh ?? 1, objectName: o.name, fit: "none",
  });
}

export function runs(parts) {
  return parts.map(([value, options], index) => ({ text: value, options: { ...options, breakLine: options.breakLine ?? false, ...(index === parts.length - 1 ? { breakLine: false } : {}) } }));
}

export function line(slide, pres, from, to, o) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  slide.addShape(pres.ShapeType.line, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipH: x2 < x1, flipV: y2 < y1,
    line: { color: o.color, width: o.lw ?? 1.75, dashType: o.dash ?? "solid", endArrowType: o.head === false ? undefined : "triangle" },
    objectName: o.name,
  });
}

export function path(slide, pres, points, o) {
  for (let index = 1; index < points.length; index += 1) {
    const last = index === points.length - 1;
    line(slide, pres, points[index - 1], points[index], { ...o, head: last && o.head !== false, name: `${o.name}-${index}` });
  }
  return points.slice(1).map((_, index) => `${o.name}-${index + 1}`);
}

export function art(slide, id, layer, x0, y0, o = {}) {
  const item = manifest.art[id].layers[layer];
  const scale = o.scale ?? 1;
  slide.addImage({
    path: join(assetDir, item.file), x: x0 + (item.x / 100) * scale, y: y0 + (item.y / 100) * scale,
    w: (item.w / 100) * scale, h: (item.h / 100) * scale, objectName: o.name ?? `${id}-${layer}`, altText: o.alt ?? `${id} ${layer}`,
  });
  return o.name ?? `${id}-${layer}`;
}

export function shot(slide, id, o) {
  const item = manifest.shots[id];
  slide.addImage({ path: join(assetDir, item.file), x: o.x, y: o.y, w: o.w, h: (o.w * item.h) / item.w, objectName: o.name ?? `shot-${id}`, altText: o.alt });
  return (o.w * item.h) / item.w;
}

export function badge(slide, pres, kind, x, y, name) {
  const style = EVIDENCE[kind];
  const w = style.label.length * 0.074 + 0.3;
  card(slide, pres, style.label, { x, y, w, h: 0.26, r: 0.13, fill: style.fill, line: style.line, dash: style.dash, color: style.color, size: 8.5, bold: true, margin: 0, name: name ?? `badge-${kind}` });
  return w;
}

export function cite(slide, value) {
  text(slide, value, { x: 4.4, y: 7.02, w: 7.6, h: 0.26, size: Z.caption, color: K.sage, align: "right", name: "citation" });
}
// Drawing helpers for every slide: text, boxes, arrows, illustration layers, screenshots and evidence badges.
