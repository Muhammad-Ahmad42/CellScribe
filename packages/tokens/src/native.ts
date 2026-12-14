import type { TokenMap } from "./source.ts";

type FontSize = [string, Record<string, string>];

function named(map: TokenMap, prefix: string): TokenMap {
  return Object.fromEntries(
    Object.entries(map)
      .filter(([name]) => name.startsWith(prefix) && !name.includes("--", 2))
      .map(([name, value]) => [name.slice(prefix.length), value]),
  );
}

function fontSizes(map: TokenMap): Record<string, FontSize> {
  const parts: Record<string, string> = { "line-height": "lineHeight", "font-weight": "fontWeight", "letter-spacing": "letterSpacing" };
  return Object.fromEntries(
    Object.entries(named(map, "--text-")).map(([name, size]) => {
      const extra = Object.entries(parts)
        .filter(([part]) => map[`--text-${name}--${part}`] !== undefined)
        .map(([part, key]) => [key, map[`--text-${name}--${part}`] as string]);
      return [name, [size, Object.fromEntries(extra)]];
    }),
  );
}

function lastLayer(shadow: string): string {
  const layers = shadow.split(/,(?![^(]*\))/).map((layer) => layer.trim());
  return layers[layers.length - 1] ?? "none";
}

function colourVariables(map: TokenMap): string {
  return Object.entries(named(map, "--color-"))
    .map(([name, value]) => `  --color-${name}: ${value};`)
    .join("\n");
}

export function phoneTheme(light: TokenMap, phone: TokenMap = {}) {
  const colors = Object.fromEntries(Object.keys(named(light, "--color-")).map((name) => [name, `var(--color-${name})`]));
  return {
    colors: { transparent: "transparent", current: "currentColor", ...colors },
    spacing: named(light, "--spacing-"),
    borderRadius: named(light, "--radius-"),
    fontSize: fontSizes(light),
    fontWeight: named(light, "--font-weight-"),
    letterSpacing: named(light, "--tracking-"),
    maxWidth: named(light, "--container-"),
    opacity: { disabled: light["--opacity-disabled"] ?? "1" },
    boxShadow: {
      card: phone["--shadow-card"] ?? lastLayer(light["--shadow-card"] ?? "none"),
      raised: lastLayer(light["--shadow-raised"] ?? "none"),
      none: "none",
    },
  };
}

export function phoneCss(light: TokenMap, dark: TokenMap): string {
  const directives = "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n";
  return `${directives}\n:root {\n${colourVariables(light)}\n}\n\n.dark:root {\n${colourVariables(dark)}\n}\n`;
}
// The phone theme: a Tailwind 3 theme for NativeWind and the colour variables of Daylight and Midnight.
