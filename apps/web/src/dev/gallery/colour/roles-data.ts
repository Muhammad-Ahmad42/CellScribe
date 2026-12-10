const SW = {
  night: "bg-night",
  graphite: "bg-graphite",
  pearl: "bg-pearl",
  mist: "bg-mist",
  emerald: "bg-emerald",
  mint: "bg-mint",
  white: "bg-(--doc-colour-white)",
  s2d: "bg-(--doc-colour-surface-2-dark)",
  s3d: "bg-(--doc-colour-surface-3-dark)",
  tintd: "bg-(--doc-colour-tint-dark)",
  bord: "bg-(--doc-colour-border-dark)",
  s2l: "bg-(--doc-colour-surface-2-light)",
  s3l: "bg-(--doc-colour-surface-3-light)",
  tintl: "bg-(--doc-colour-tint-light)",
  bordl: "bg-(--doc-colour-border-light)",
  textl: "bg-(--doc-colour-text-light)",
  mutedl: "bg-(--doc-colour-muted-light)",
  onp: "bg-(--doc-colour-on-primary)",
  linkl: "bg-(--doc-colour-link-light)",
  nav: "bg-(--doc-colour-nav-dark)",
  accl: "bg-(--doc-colour-accent-light)",
  glassd: "bg-(--doc-colour-glass-dark)",
  glassl: "bg-(--doc-colour-glass-light)",
  paneld: "bg-(--doc-colour-panel-dark)",
} as const;

export type RoleRow = { key: string; mid: string; day: string };

export const SURFACE_ROWS: RoleRow[] = [
  { key: "ground", mid: SW.night, day: SW.white },
  { key: "surface-1", mid: SW.graphite, day: SW.white },
  { key: "surface-2", mid: SW.s2d, day: SW.s2l },
  { key: "surface-3", mid: SW.s3d, day: SW.s3l },
  { key: "tint", mid: SW.tintd, day: SW.tintl },
  { key: "border", mid: SW.bord, day: SW.bordl },
  { key: "text", mid: SW.pearl, day: SW.textl },
  { key: "text-muted", mid: SW.mist, day: SW.mutedl },
];

export const ACTION_ROWS: RoleRow[] = [
  { key: "primary", mid: SW.emerald, day: SW.emerald },
  { key: "on-primary", mid: SW.onp, day: SW.onp },
  { key: "primary-hover", mid: SW.mint, day: SW.mint },
  { key: "primary-text", mid: SW.mint, day: SW.linkl },
  { key: "nav-active", mid: SW.nav, day: SW.graphite },
  { key: "accent", mid: SW.mint, day: SW.accl },
  { key: "glass", mid: SW.glassd, day: SW.glassl },
  { key: "glass-panel", mid: SW.paneld, day: SW.white },
];
// The Roles tables' rows: each role's swatch classes in Midnight and Daylight, fixed values whatever the theme.
