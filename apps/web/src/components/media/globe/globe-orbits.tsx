import { GLOBE_BOX } from "./globe-halo";
import { halfOrbit, ORBITS } from "./globe-sky";

const OUTSIDE = "globe-outside";
const LINE = "fill-none stroke-globe-line";
const SIGNALS = [
  "animate-orbit-signal",
  "animate-orbit-signal-slow [animation-delay:calc(var(--dur-orbit-signal-slow)*-0.45)] [animation-direction:reverse]",
  "animate-orbit-signal [animation-delay:calc(var(--dur-orbit-signal)*-0.7)]",
] as const;

export function GlobeOrbits() {
  return (
    <svg viewBox={GLOBE_BOX} className="absolute inset-0 size-full">
      <mask id={OUTSIDE}>
        <rect x="-800" y="-800" width="1600" height="1600" fill="white" />
        <circle r="502" fill="black" />
      </mask>
      {ORBITS.map((orbit, index) => (
        <g key={orbit.rx} transform={`rotate(${orbit.turn})`}>
          <path
            d={halfOrbit(orbit, false)}
            mask={`url(#${OUTSIDE})`}
            strokeOpacity="0.2"
            vectorEffect="non-scaling-stroke"
            className={LINE}
          />
          <path
            d={halfOrbit(orbit, true)}
            strokeOpacity="0.24"
            vectorEffect="non-scaling-stroke"
            className={LINE}
          />
          <path
            d={halfOrbit(orbit, true)}
            pathLength={1}
            strokeDasharray="0.08 0.92"
            strokeLinecap="round"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            className={`fill-none stroke-globe-rim opacity-0 ${SIGNALS[index] ?? ""}`}
          />
        </g>
      ))}
    </svg>
  );
}
// The orbits round the globe: each far half hidden behind it, each near half with a light that travels along it now and then.
