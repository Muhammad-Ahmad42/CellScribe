"use client";

import { tokens } from "@cellscribe/tokens";
import { m, useMotionValue, useTransform, type Transition } from "motion/react";
import { useEffect, useRef, type ComponentProps } from "react";

import { UploadTrail } from "./upload-trail";
import { useChasedProgress } from "../hooks/use-chased-progress";
import type { BallPhase } from "../lib/shot-fate";
import { seamPath, shotPoint, type Box, type Geometry } from "../lib/shot-path";

const { duration, ease } = tokens.motion;
const seconds = (milliseconds: number) => milliseconds / 1000;
const SHAKE = [0, -6, 6, -4, 0];
const BOUNCE = 56;
const RADIUS = 20;
const EDGE = 2;

export type BallView = {
  key: string;
  label: string;
  phase: BallPhase;
  target: number | null;
  x: number;
};

type UploadBallProps = {
  ball: BallView;
  geo: Geometry;
  box: Box;
  onLand: (key: string, x: number) => void;
  onGone: (key: string) => void;
};

type Finish = ComponentProps<typeof m.div>["animate"];

function finish(phase: BallPhase, fall: number, away: number): Finish {
  const out: Transition = {
    duration: seconds(duration.panel * 2),
    ease: [...ease.exit] as [number, number, number, number],
  };
  switch (phase) {
    case "refuse":
      return { x: SHAKE, opacity: [1, 1, 1, 1, 0], transition: out };
    case "score":
      return {
        opacity: 0,
        transition: { ...out, delay: seconds(duration.panel * 2) },
      };
    case "bounce":
      return { x: away, y: fall, opacity: 0, transition: out };
    case "drop":
      return { y: fall, opacity: 0, transition: out };
    case "fall":
      return { y: fall, opacity: 0.6, transition: out };
    default:
      return { x: 0, y: 0, opacity: 1, transition: { duration: 0 } };
  }
}

type Place = { x: number; geo: Geometry; height: number };

const pointOf = ({ x, geo, height }: Place, t: number) =>
  shotPoint({ x, y: geo.floor }, geo, height, t);

export function UploadBall({
  ball,
  geo,
  box,
  onLand,
  onGone,
}: UploadBallProps) {
  const { shown, reset } = useChasedProgress(ball.target);
  const place = useMotionValue({ x: ball.x, geo, height: box.height });
  const lastPhase = useRef(ball.phase);
  useEffect(() => {
    place.set({ x: ball.x, geo, height: box.height });
  }, [place, ball.x, geo, box.height]);
  const x = useTransform(() => pointOf(place.get(), shown.get()).x);
  const y = useTransform(() => pointOf(place.get(), shown.get()).y);
  const seams = useTransform(() =>
    seamPath(pointOf(place.get(), shown.get()), RADIUS, shown.get()),
  );
  const here = pointOf(place.get(), shown.get());
  useEffect(() => {
    if (ball.phase === "fall")
      onLand(ball.key, pointOf(place.get(), shown.get()).x);
    if (lastPhase.current === "fall" && ball.phase !== "fall") reset();
    lastPhase.current = ball.phase;
  }, [ball.phase, ball.key, onLand, place, shown, reset]);
  const warn = ball.phase === "refuse" || ball.phase === "bounce";
  const away = geo.rim.x > box.width / 2 ? -BOUNCE : BOUNCE;
  return (
    <>
      {ball.phase === "fly" ? (
        <UploadTrail x={ball.x} geo={geo} box={box} shown={shown} />
      ) : null}
      <m.g
        animate={finish(ball.phase, geo.floor - here.y, away)}
        onAnimationComplete={() => {
          if (ball.phase === "drop") onGone(ball.key);
        }}
      >
        <m.circle
          cx={x}
          cy={y}
          r={RADIUS}
          strokeWidth={EDGE}
          className={`fill-primary ${warn ? "stroke-warning" : "stroke-primary-hover"}`}
        />
        <m.path
          d={seams}
          strokeWidth={EDGE}
          className="fill-none stroke-primary-pressed"
        />
        <m.text
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-on-primary text-mark font-semibold"
        >
          {ball.label}
        </m.text>
      </m.g>
    </>
  );
}
// One ball: it rides the arc with the real progress, spins with distance, and ends as its row's state says.
