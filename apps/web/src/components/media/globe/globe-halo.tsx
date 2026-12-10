import { GLOBE_FILLS, GlobeGradients } from "./globe-gradients";

export const GLOBE_BOX = "-800 -800 1600 1600";

export function GlobeHalo() {
  return (
    <svg viewBox={GLOBE_BOX} className="absolute inset-0 size-full">
      <GlobeGradients />
      <circle r="500" fill={`url(#${GLOBE_FILLS.body})`} />
      <g className="animate-globe-glow">
        <circle r="760" fill={`url(#${GLOBE_FILLS.air})`} />
        <circle
          r="500"
          fill="none"
          stroke={`url(#${GLOBE_FILLS.rim})`}
          strokeWidth="2.4"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}
// The globe's body and air: a dark shaded sphere, a soft atmosphere ring and a rim lit from above, breathing slowly.
