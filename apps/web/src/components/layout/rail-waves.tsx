const LINES = Array.from({ length: 18 }, (_, index) => {
  const start = 262 - index * 3;
  const bend = 190 - index * 3;
  const end = 20 + index * 10;
  return {
    d: `M -12 ${start} C 70 ${start + 6}, 110 ${bend}, 244 ${end}`,
    opacity: 0.08 + 0.3 * Math.sin((Math.PI * (index + 1)) / 19),
  };
});

const FADE = "rail-waves-fade";

export function RailWaves() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 232 280"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 bottom-0 -z-1 h-rail-waves w-full opacity-(--rail-waves-fade) solid-ground:hidden"
    >
      <defs>
        <linearGradient
          id={FADE}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2="280"
        >
          <stop
            offset="0"
            stopOpacity="0"
            className="[stop-color:var(--color-rail-waves)]"
          />
          <stop
            offset="0.45"
            className="[stop-color:var(--color-rail-waves)]"
          />
          <stop
            offset="1"
            stopOpacity="0"
            className="[stop-color:var(--color-rail-waves)]"
          />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${FADE})`} className="animate-rail-waves">
        {LINES.map((line) => (
          <path
            key={line.d}
            d={line.d}
            strokeOpacity={line.opacity}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
    </svg>
  );
}
// The rail's foot on the image ground (P243): a ribbon of thin emerald lines that drifts very slowly, hidden on solid grounds.
