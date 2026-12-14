"use client";

import { useReducedMotion } from "motion/react";
import type { RefObject } from "react";

import type { useShots } from "../hooks/use-shots";
import type { Ghost } from "../lib/shot-diff";
import { ballPhase, ballTarget, fileExtension } from "../lib/shot-fate";
import { courtGeometry, type Box, type Point } from "../lib/shot-path";
import type { UploadRow } from "../store/upload-rows";
import { UploadAim } from "./upload-aim";
import { UploadBall, type BallView } from "./upload-ball";
import { UploadCounter } from "./upload-counter";
import { UploadHoop } from "./upload-hoop";
import { UploadScore } from "./upload-score";

type UploadCourtProps = {
  rows: readonly UploadRow[];
  box: Box | null;
  boxRef: RefObject<HTMLDivElement | null>;
  aim: Point | null;
  shots: ReturnType<typeof useShots>;
  words: { counter: string; plusOne: string };
};

const rowBall = (row: UploadRow, x: number): BallView => ({
  key: row.key,
  label: fileExtension(row.name),
  phase: ballPhase(row.state),
  target: ballTarget(row.state),
  x,
});

const ghostBall = (ghost: Ghost): BallView => ({
  key: ghost.key,
  label: fileExtension(ghost.name),
  phase: "drop",
  target: ghost.target,
  x: ghost.x,
});

export function UploadCourt({
  rows,
  box,
  boxRef,
  aim,
  shots,
  words,
}: UploadCourtProps) {
  const reduced = useReducedMotion();
  const geo = box ? courtGeometry(box) : null;
  const count = rows.filter((row) => row.state.kind === "received").length;
  const live = geo && box && !reduced;
  const balls = [
    ...rows
      .filter((row) => row.key in shots.xs)
      .map((row) => rowBall(row, shots.xs[row.key] ?? 0)),
    ...shots.ghosts.map(ghostBall),
  ];
  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-1 overflow-hidden"
    >
      <div className="absolute end-3 bottom-3">
        <UploadCounter count={count} template={words.counter} />
      </div>
      {geo && box ? (
        <svg
          viewBox={`0 0 ${box.width} ${box.height}`}
          className="absolute inset-0 size-full"
        >
          <UploadHoop geo={geo} lit={aim !== null} />
          {live && aim ? <UploadAim from={aim} geo={geo} box={box} /> : null}
          {live
            ? balls.map((ball) => (
                <UploadBall
                  key={ball.key}
                  ball={ball}
                  geo={geo}
                  box={box}
                  onLand={shots.land}
                  onGone={shots.clearGhost}
                />
              ))
            : null}
          {live
            ? shots.scored.map((key) => (
                <UploadScore
                  key={key}
                  geo={geo}
                  label={words.plusOne}
                  onDone={() => shots.clearScore(key)}
                />
              ))
            : null}
        </svg>
      ) : null}
    </div>
  );
}
// E3's court: the hoop, the counter, the aim, and a ball for each file; under reduced motion only the hoop and the counter show.
