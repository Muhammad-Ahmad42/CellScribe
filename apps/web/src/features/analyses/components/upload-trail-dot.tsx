"use client";

import { m, useTransform, type MotionValue } from "motion/react";

type TrailDotProps = {
  at: number;
  cx: number;
  cy: number;
  shown: MotionValue<number>;
};

export function TrailDot({ at, cx, cy, shown }: TrailDotProps) {
  const opacity = useTransform(() => (at > shown.get() ? 1 : 0));
  return (
    <m.circle
      cx={cx}
      cy={cy}
      r="2"
      opacity={opacity}
      className="fill-primary"
    />
  );
}
// One dot of the trail: shown until the ball has passed it.
