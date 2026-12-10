import { tokens } from "@cellscribe/tokens";
import type { HTMLAttributes } from "react";

import { mergeClasses } from "@/lib/styling/variants";

const BOX = tokens.ring.box;
const RADIUS = tokens.ring.radius;
const CENTRE = BOX / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type HealthRingProps = HTMLAttributes<HTMLDivElement> & {
  score: number | null;
  max?: number;
  label: string;
  missing?: string;
  reveal?: boolean;
};

export function HealthRing({
  score,
  max = 100,
  label,
  missing,
  reveal,
  className,
  ...rest
}: HealthRingProps) {
  const share = Math.min(Math.max((score ?? 0) / max, 0), 1);
  const arc = (share * CIRCUMFERENCE).toFixed(1);
  const circle = {
    cx: CENTRE,
    cy: CENTRE,
    r: RADIUS,
    fill: "none",
    strokeWidth: tokens.ring.stroke,
  };
  return (
    <div
      className={mergeClasses("relative size-health-ring shrink-0", className)}
      {...rest}
    >
      <svg
        viewBox={`0 0 ${BOX} ${BOX}`}
        role="img"
        aria-label={label}
        className="block size-full"
      >
        <circle {...circle} className="stroke-ring-track" />
        {share > 0 ? (
          <circle
            {...circle}
            className={mergeClasses("stroke-accent", reveal && "ring-reveal")}
            strokeLinecap="round"
            strokeDasharray={`${arc} ${CIRCUMFERENCE.toFixed(1)}`}
            transform={`rotate(-90 ${CENTRE} ${CENTRE})`}
          />
        ) : null}
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-0 grid place-items-center text-ring-score tabular-nums"
      >
        {score ?? missing}
      </span>
    </div>
  );
}
// The HealthRing (D1, Cards board): a 72 ring filled to the score, which it may reveal; with no score, the track and the missing mark.
