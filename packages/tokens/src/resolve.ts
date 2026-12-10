import { formatColour, mixColours, parseColour } from "./colour.ts";
import type { TokenMap } from "./source.ts";

const WEB_ONLY = /var\(--font-face-[a-z-]+\),\s*/g;

function callAt(value: string, name: string): { start: number; end: number; inner: string } | null {
  const start = value.indexOf(`${name}(`);
  if (start < 0) return null;
  let depth = 0;
  for (let i = start + name.length; i < value.length; i += 1) {
    if (value[i] === "(") depth += 1;
    if (value[i] === ")") depth -= 1;
    if (depth === 0) {
      return { start, end: i + 1, inner: value.slice(start + name.length + 1, i) };
    }
  }
  return null;
}

function splitTop(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of text) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (char === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else current += char;
  }
  return [...parts, current.trim()];
}

function mix(inner: string): string | null {
  const [space, first, second] = splitTop(inner);
  const match = /^(.*)\s+([\d.]+)%$/.exec(first ?? "");
  const a = parseColour(match?.[1] ?? "");
  const b = parseColour(second ?? "");
  if (space !== "in srgb" || !match || !a || !b) return null;
  return formatColour(mixColours(a, Number(match[2]) / 100, b));
}

function resolveValue(value: string, map: TokenMap, seen: Set<string>): string | null {
  let out = value.replace(WEB_ONLY, "");
  for (let call = callAt(out, "var"); call; call = callAt(out, "var")) {
    const name = call.inner.trim();
    const target = map[name];
    if (target === undefined || seen.has(name)) return null;
    const resolved = resolveValue(target, map, new Set([...seen, name]));
    if (resolved === null) return null;
    out = out.slice(0, call.start) + resolved + out.slice(call.end);
  }
  for (let call = callAt(out, "color-mix"); call; call = callAt(out, "color-mix")) {
    const mixed = mix(call.inner);
    if (mixed === null) return null;
    out = out.slice(0, call.start) + mixed + out.slice(call.end);
  }
  return out;
}

export function resolveAll(map: TokenMap): TokenMap {
  return Object.fromEntries(
    Object.keys(map).flatMap((name) => {
      const value = resolveValue(map[name] ?? "", map, new Set([name]));
      return value === null ? [] : [[name, value]];
    }),
  );
}
// Resolves every token to a plain value, following variables and computing colour mixes, for outputs without CSS variables.
