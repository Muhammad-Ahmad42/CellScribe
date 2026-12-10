import { GLOBE_BOX } from "./globe-halo";
import { MESH, MESH_LINES, PARTICLES } from "./globe-sky";

const PULSES = [
  "animate-mesh-pulse",
  "animate-mesh-pulse-slow [animation-delay:calc(var(--dur-mesh-pulse-slow)*-0.3)]",
  "animate-mesh-pulse [animation-delay:calc(var(--dur-mesh-pulse)*-0.55)]",
  "animate-mesh-pulse-slow [animation-delay:calc(var(--dur-mesh-pulse-slow)*-0.8)]",
] as const;

const DRIFTS = [
  "animate-particle",
  "animate-particle-slow [animation-delay:calc(var(--dur-particle-slow)*-0.4)] [animation-direction:reverse]",
  "animate-particle [animation-delay:calc(var(--dur-particle)*-0.7)]",
] as const;

const SPOT = "origin-center [transform-box:fill-box]";

export function GlobeSparks() {
  return (
    <svg viewBox={GLOBE_BOX} className="absolute inset-0 size-full">
      <g strokeOpacity="0.16" className="stroke-globe-line">
        {MESH_LINES.map(([from, to]) => (
          <line
            key={`${from}-${to}`}
            x1={MESH[from]?.x}
            y1={MESH[from]?.y}
            x2={MESH[to]?.x}
            y2={MESH[to]?.y}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      {MESH.map(({ x, y }, index) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="4"
          fillOpacity="0.7"
          className={`fill-globe-hub ${SPOT} ${PULSES[index % PULSES.length] ?? ""}`}
        />
      ))}
      {PARTICLES.map(({ x, y }, index) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={1.6 + (index % 3) * 0.6}
          className={`fill-globe-rim motion-reduce:hidden ${DRIFTS[index % DRIFTS.length] ?? ""}`}
        />
      ))}
    </svg>
  );
}
// The sparks round the globe: a faint mesh above the rim whose nodes pulse at staggered times, and a few slow drifting particles.
