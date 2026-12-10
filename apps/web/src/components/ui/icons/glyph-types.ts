export type Shape = readonly [string, Readonly<Record<string, string>>];
export type Path = readonly [d: string, opacity?: number];
export type Glyph =
  | { name: string; paths: readonly (readonly (string | number)[])[] }
  | { shapes: readonly Shape[] };
// The two kinds of icon the registry holds: filled Phosphor paths, or the app's own stroked shapes.
