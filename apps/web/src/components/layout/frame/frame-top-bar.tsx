"use client";

import type { ReactNode } from "react";

import { TopBar } from "@/components/layout/top-bar";
import { FrameScope } from "@/lib/frame";

import { type EndSlots, EndTriggers } from "./end-triggers";
import type { FrameModel } from "./frame-model";
import type { FrameWords } from "./frame-words";
import { PausedPill } from "./paused-pill";
import { TopBarSkeleton } from "./top-bar-skeleton";
import { TopBarStart } from "./top-bar-start";
import { useScrolled } from "./use-scrolled";

export interface TopBarSlots extends EndSlots {
  switcher?: ReactNode;
}

type FrameTopBarProps = {
  model: FrameModel;
  words: FrameWords;
  slots: TopBarSlots;
};

export function FrameTopBar({ model, words, slots }: FrameTopBarProps) {
  const scrolled = useScrolled();
  const { status } = model;
  const loading = status === "loading";
  const end = loading ? (
    <TopBarSkeleton part="end" />
  ) : status === "ready" ? (
    <FrameScope>
      <PausedPill label={words.paused} className="hidden tablet:inline-flex" />
      <EndTriggers words={words} initials={model.initials} slots={slots} />
    </FrameScope>
  ) : null;
  return (
    <TopBar
      scrolled={scrolled}
      aria-busy={loading || undefined}
      actions={end}
      className="sticky top-0 z-(--z-sticky)"
    >
      {loading ? <TopBarSkeleton part="start" /> : null}
      {status === "ready" ? (
        <TopBarStart model={model} words={words} switcher={slots.switcher} />
      ) : null}
    </TopBar>
  );
}
// The top bar (C1 §4.1, §10): sticky, glass under content; the start, the paused pill, help, bell and account; skeletons while loading.
