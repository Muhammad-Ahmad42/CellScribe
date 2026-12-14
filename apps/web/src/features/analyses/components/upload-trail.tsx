"use client";

import type { MotionValue } from "motion/react";

import {
  controlPoint,
  pointAt,
  RIM_AT,
  type Box,
  type Geometry,
} from "../lib/shot-path";
import { TrailDot } from "./upload-trail-dot";

const DOTS = 10;

type UploadTrailProps = {
  x: number;
  geo: Geometry;
  box: Box;
  shown: MotionValue<number>;
};

export function UploadTrail({ x, geo, box, shown }: UploadTrailProps) {
  const from = { x, y: geo.floor };
  const via = controlPoint(from, geo.rim, box.height);
  return (
    <g>
      {Array.from({ length: DOTS }, (_, index) => {
        const t = (index + 1) / (DOTS + 1);
        const at = pointAt(from, via, geo.rim, t);
        return (
          <TrailDot
            key={index}
            at={t * RIM_AT}
            cx={at.x}
            cy={at.y}
            shown={shown}
          />
        );
      })}
    </g>
  );
}
// The dotted trail: the path still ahead of a flying ball, each dot gone once the ball has passed it.
