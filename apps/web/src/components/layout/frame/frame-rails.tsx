"use client";

import type { FrameModel } from "./frame-model";
import { FrameRail } from "./frame-rail";
import type { FrameWords } from "./frame-words";
import { RailSkeleton } from "./rail-skeleton";

const RAIL = "sticky top-0 hidden h-screen self-start overflow-y-auto";
const FULL = `${RAIL} desktop:flex`;
const ICONS = `${RAIL} laptop:flex desktop:hidden`;

type FrameRailsProps = { model: FrameModel; words: FrameWords };

export function FrameRails({ model, words }: FrameRailsProps) {
  if (model.status === "ready") {
    return (
      <>
        <FrameRail model={model} words={words} className={FULL} />
        <FrameRail model={model} words={words} compact className={ICONS} />
      </>
    );
  }
  const busy = model.status === "loading";
  const shared = { label: words.main, home: model.home, busy };
  return (
    <>
      <RailSkeleton {...shared} className={FULL} />
      <RailSkeleton {...shared} compact className={ICONS} />
    </>
  );
}
// The two rails, each shown at its widths only (C1 §10): the full rail from 1280, the icon rail from 1024; skeletons until /v1/me loads.
