import type { MapState } from "./map-types";

export type MapPalette = {
  fill: Record<MapState, string>;
  stroke: Record<MapState, string>;
  primary: string;
  onPrimary: string;
  ground: string;
};

const FILL_VARIABLES: Record<MapState, string> = {
  critical: "--color-critical-soft",
  major: "--color-warning-soft",
  minor: "--color-info-soft",
  normal: "--color-success-soft",
  nodata: "--color-neutral-soft",
  neutral: "--color-surface-3",
};

const STROKE_VARIABLES: Record<MapState, string> = {
  critical: "--color-critical",
  major: "--color-warning",
  minor: "--color-info",
  normal: "--color-success",
  nodata: "--color-neutral",
  neutral: "--color-border-strong",
};

const STATES = Object.keys(FILL_VARIABLES) as MapState[];

function pick(
  styles: CSSStyleDeclaration,
  variables: Record<MapState, string>,
): Record<MapState, string> {
  const entries = STATES.map(
    (state) =>
      [state, styles.getPropertyValue(variables[state]).trim()] as const,
  );
  return Object.fromEntries(entries) as Record<MapState, string>;
}

export function readPalette(): MapPalette {
  const styles = getComputedStyle(document.documentElement);
  const value = (name: string) => styles.getPropertyValue(name).trim();
  return {
    fill: pick(styles, FILL_VARIABLES),
    stroke: pick(styles, STROKE_VARIABLES),
    primary: value("--color-primary"),
    onPrimary: value("--color-on-primary"),
    ground: value("--color-surface-2"),
  };
}

export function stateMatch(
  colours: Record<MapState, string>,
  fallback: string,
) {
  return [
    "match",
    ["get", "state"],
    ...STATES.flatMap((state) => [state, colours[state] || fallback]),
    fallback,
  ];
}
// The map's colours, read from the token variables of the theme in force; nothing here is a literal colour.
