"use client";

import Link from "next/link";

import { BottomBar } from "@/components/layout/bottom-bar";
import { BottomItem } from "@/components/layout/bottom-item";
import { Skeleton } from "@/components/ui/skeleton";

import type { FrameModel } from "./frame-model";
import { FrameSheet } from "./frame-sheet";
import type { FrameWords } from "./frame-words";
import { RAIL_GLYPHS } from "@/components/layout/rail-glyphs";
import { ellipsisGlyph } from "@/components/ui/icons";

type FrameBottomBarProps = { model: FrameModel; words: FrameWords };

const SAFE_AREA =
  "fixed inset-x-0 bottom-0 z-(--z-sticky) h-[calc(var(--spacing-bottombar)+env(safe-area-inset-bottom))] pb-[calc(var(--spacing-1)+env(safe-area-inset-bottom))] tablet:hidden";

const PLACES = ["first", "second", "third", "fourth"] as const;

export function FrameBottomBar({ model, words }: FrameBottomBarProps) {
  if (model.status !== "ready") {
    return (
      <BottomBar
        label={words.main}
        aria-busy={model.status === "loading" || undefined}
        className={SAFE_AREA}
      >
        {model.status === "loading"
          ? PLACES.map((key) => (
              <Skeleton
                key={key}
                className="h-bottom-icon-height w-bottom-icon-width self-center rounded-full"
              />
            ))
          : null}
      </BottomBar>
    );
  }
  return (
    <BottomBar label={words.main} className={SAFE_AREA}>
      {model.bottomBar.map((item) => (
        <BottomItem
          key={item.area}
          link={Link}
          href={item.href}
          label={item.label}
          icon={RAIL_GLYPHS[item.icon]}
          current={item.current}
        />
      ))}
      <FrameSheet
        side="bottom"
        items={model.more}
        words={words}
        trigger={
          <BottomItem
            label={words.more}
            icon={ellipsisGlyph}
            current={model.more.some((item) => item.current)}
          />
        }
      />
    </BottomBar>
  );
}
// The phone bottom bar (C1 §10): Home, Approvals and Reports, then More, which opens the rest and takes the pill for them (P153).
