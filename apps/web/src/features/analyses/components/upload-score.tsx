"use client";

import { tokens } from "@cellscribe/tokens";
import { m } from "motion/react";

import { SuccessBurst } from "@/components/media/success-burst";

import type { Geometry } from "../lib/shot-path";

const RISE = 36;

type UploadScoreProps = { geo: Geometry; label: string; onDone: () => void };

export function UploadScore({ geo, label, onDone }: UploadScoreProps) {
  const { left, top, size } = geo.hoop;
  return (
    <>
      <foreignObject x={left} y={top} width={size} height={size}>
        <SuccessBurst onDone={onDone} className="size-full" />
      </foreignObject>
      <m.text
        x={left + size / 2}
        y={top}
        textAnchor="middle"
        initial={{ y: top, opacity: 1 }}
        animate={{
          y: top - RISE,
          opacity: 0,
          transition: { duration: (tokens.motion.duration.panel * 4) / 1000 },
        }}
        className="fill-success text-label font-semibold"
      >
        {label}
      </m.text>
    </>
  );
}
// The score: the success burst over the hoop and "+1" rising from it.
