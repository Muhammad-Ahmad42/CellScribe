import {
  groundDefaults,
  groundImage,
  type Keyframes,
  type Source,
  type TokenMap,
} from "./source.ts";

export const SELECTORS = {
  dark: ':root[data-theme|="dark"]',
  image: ':root[data-theme="dark"][data-ground="image"]',
  solid: ':root[data-theme$="-solid"]',
  root: ":root, :root[data-theme]",
};

function declarations(map: TokenMap, indent: string): string[] {
  return Object.entries(map).map(([name, value]) => `${indent}${name}: ${value};`);
}

function block(selector: string, map: TokenMap, indent = "  "): string[] {
  return [`${indent}${selector} {`, ...declarations(map, `${indent}  `), `${indent}}`];
}

function keyframes(frames: Keyframes, indent: string): string[] {
  return Object.entries(frames).flatMap(([name, steps]) => [
    `${indent}@keyframes ${name} {`,
    ...Object.entries(steps).flatMap(([step, map]) =>
      block(step, map, `${indent}  `),
    ),
    `${indent}}`,
  ]);
}

function darkResets(source: Source): TokenMap {
  return Object.fromEntries(
    Object.entries(source.ground).map(([name, token]) => [
      name,
      token.default ?? source.theme.dark[name] ?? "initial",
    ]),
  );
}

const OUTSIDE_THEME = /^--shadow-/;

function split(source: Source): [TokenMap, TokenMap] {
  const defaults = Object.entries({
    ...source.primitive,
    ...source.theme.light,
    ...source.component,
    ...groundDefaults(source),
  });
  return [
    Object.fromEntries(defaults.filter(([name]) => !OUTSIDE_THEME.test(name))),
    Object.fromEntries(defaults.filter(([name]) => OUTSIDE_THEME.test(name))),
  ];
}

function themeBlock(source: Source): string[] {
  return [
    "@theme static {",
    "  --*: initial;",
    ...declarations(split(source)[0], "  "),
    ...keyframes(source.keyframes, "  "),
    "}",
  ];
}

function layerBlock(source: Source): string[] {
  return [
    "@layer theme {",
    ...block(":root", { "color-scheme": "light", ...split(source)[1] }),
    ...block(SELECTORS.dark, { "color-scheme": "dark", ...source.theme.dark }),
    ...block(SELECTORS.image, groundImage(source)),
    ...block(SELECTORS.solid, source.solid),
    "  @media (prefers-reduced-transparency: reduce) {",
    ...block(SELECTORS.image, darkResets(source), "    "),
    ...block(SELECTORS.root, source.solid, "    "),
    "  }",
    "  @media (prefers-reduced-motion: reduce) {",
    ...block(SELECTORS.root, source.reducedMotion, "    "),
    "  }",
    "}",
  ];
}

export function themeCss(source: Source): string {
  return [...themeBlock(source), "", ...layerBlock(source), ""].join("\n");
}

export function galleryCss(source: Source): string {
  return [...block(":root", source.gallery, ""), ""].join("\n");
}
// Writes the Tailwind theme of both themes, the image ground, solid surfaces and reduced motion, and the gallery's own variables.
