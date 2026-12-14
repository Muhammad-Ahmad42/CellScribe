import { readFileSync, readdirSync } from "node:fs";

export type TokenMap = Record<string, string>;
export type GroundToken = { default?: string; image: string };
export type Keyframes = Record<string, Record<string, TokenMap>>;
export type ScriptValue = number | number[];
export type Script = Record<string, Record<string, ScriptValue>>;

export type Source = {
  primitive: TokenMap;
  theme: { light: TokenMap; dark: TokenMap };
  component: TokenMap;
  ground: Record<string, GroundToken>;
  solid: TokenMap;
  reducedMotion: TokenMap;
  keyframes: Keyframes;
  gallery: TokenMap;
  script: Script;
  email: TokenMap;
  phone?: TokenMap;
};

export const SOURCE_URL = new URL("./tokens.json", import.meta.url);
export const GALLERY_URL = new URL("./gallery/", import.meta.url);

function galleryParts(): TokenMap {
  const files = readdirSync(GALLERY_URL).filter((name) => name.endsWith(".json")).sort();
  return Object.assign(
    {},
    ...files.map((name) => JSON.parse(readFileSync(new URL(name, GALLERY_URL), "utf8")) as TokenMap),
  );
}

export function loadSource(): Source {
  const source = JSON.parse(readFileSync(SOURCE_URL, "utf8")) as Source;
  return { ...source, gallery: { ...source.gallery, ...galleryParts() } };
}

export function groundDefaults(source: Source): TokenMap {
  return Object.fromEntries(
    Object.entries(source.ground).flatMap(([name, token]) =>
      token.default === undefined ? [] : [[name, token.default]],
    ),
  );
}

export function groundImage(source: Source): TokenMap {
  return Object.fromEntries(
    Object.entries(source.ground).map(([name, token]) => [name, token.image]),
  );
}

export function themeMap(source: Source, theme: "light" | "dark"): TokenMap {
  return {
    ...source.primitive,
    ...source.theme.light,
    ...source.component,
    ...groundDefaults(source),
    ...(theme === "dark" ? source.theme.dark : {}),
  };
}
// The token source's types, its loader (with the gallery's board files), and the merged token maps of each theme and ground.
