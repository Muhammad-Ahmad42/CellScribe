export const GLOBE_FILLS = {
  body: "globe-body",
  rim: "globe-rim",
  air: "globe-air",
} as const;

const GLOW = "[stop-color:var(--color-globe-glow)]";
const RIM = "[stop-color:var(--color-globe-rim)]";

export function GlobeGradients() {
  return (
    <defs>
      <radialGradient id={GLOBE_FILLS.body} cx="0.5" cy="0.32" r="0.62">
        <stop offset="0" className="[stop-color:var(--color-globe-body)]" />
        <stop offset="1" className="[stop-color:var(--color-globe-shade)]" />
      </radialGradient>
      <radialGradient id={GLOBE_FILLS.air}>
        <stop offset="0.6" stopOpacity="0" className={GLOW} />
        <stop offset="0.66" stopOpacity="0.34" className={GLOW} />
        <stop offset="0.72" stopOpacity="0.08" className={GLOW} />
        <stop offset="1" stopOpacity="0" className={GLOW} />
      </radialGradient>
      <linearGradient id={GLOBE_FILLS.rim} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" className={RIM} />
        <stop offset="0.45" stopOpacity="0.25" className={RIM} />
        <stop offset="0.8" stopOpacity="0" className={RIM} />
      </linearGradient>
    </defs>
  );
}
// The globe's fills: the shaded body, the atmosphere ring and the rim gradient lit from above, all in the globe tokens.
