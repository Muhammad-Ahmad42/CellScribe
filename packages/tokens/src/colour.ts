export type Rgba = { r: number; g: number; b: number; a: number };

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGBA = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;

export function parseColour(text: string): Rgba | null {
  const value = text.trim();
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const hex = HEX.exec(value)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
    return { r: r ?? 0, g: g ?? 0, b: b ?? 0, a: 1 };
  }
  const rgba = RGBA.exec(value);
  if (!rgba) return null;
  return {
    r: Number(rgba[1]),
    g: Number(rgba[2]),
    b: Number(rgba[3]),
    a: rgba[4] === undefined ? 1 : Number(rgba[4]),
  };
}

const round = (value: number, places: number) =>
  Math.round(value * 10 ** places) / 10 ** places;

export function formatColour({ r, g, b, a }: Rgba): string {
  const channels = [r, g, b].map((c) => Math.round(c));
  if (a === 1) {
    return `#${channels.map((c) => c.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
  }
  return `rgba(${channels.join(", ")}, ${round(a, 4)})`;
}

export function mixColours(first: Rgba, share: number, second: Rgba): Rgba {
  const alpha = first.a * share + second.a * (1 - share);
  if (alpha === 0) return { r: 0, g: 0, b: 0, a: 0 };
  const channel = (key: "r" | "g" | "b") =>
    (first[key] * first.a * share + second[key] * second.a * (1 - share)) / alpha;
  return { r: channel("r"), g: channel("g"), b: channel("b"), a: alpha };
}
// Parses, formats and mixes sRGB colours the way CSS color-mix does, with premultiplied alpha.
