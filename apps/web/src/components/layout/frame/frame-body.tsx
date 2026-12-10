"use client";

import type { MouseEvent, ReactNode } from "react";

import { SkipLink } from "@/components/layout/skip-link";

import { FrameAnnouncer } from "./frame-announcer";
import { FrameBottomBar } from "./frame-bottom-bar";
import { FrameError } from "./frame-error";
import { FrameRails } from "./frame-rails";
import { type TopBarSlots, FrameTopBar } from "./frame-top-bar";
import type { FrameWords } from "./frame-words";
import { useFrameModel } from "./use-frame-model";

function focusMain(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
  document.getElementById("main")?.focus();
}

type FrameBodyProps = {
  words: FrameWords;
  slots: TopBarSlots;
  children: ReactNode;
};

export function FrameBody({ words, slots, children }: FrameBodyProps) {
  const model = useFrameModel(words);
  return (
    <>
      <SkipLink label={words.skip} onClick={focusMain} />
      <div className="flex min-h-screen flex-wrap pb-[calc(var(--spacing-bottombar)+env(safe-area-inset-bottom))] tablet:pb-0">
        <FrameRails model={model} words={words} />
        <div className="flex min-w-0 grow-999 basis-shell-content flex-col page-scrim">
          <FrameTopBar model={model} words={words} slots={slots} />
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto flex w-full max-w-page flex-col gap-page-region px-4 pt-6 pb-page-bottom outline-none has-[[data-crumbs]]:pt-page-top-crumbs tablet:px-6 desktop:px-page-inline wide:max-w-page-wide"
          >
            {model.status === "error" ? <FrameError words={words} /> : children}
          </main>
        </div>
        <FrameBottomBar model={model} words={words} />
      </div>
      <FrameAnnouncer words={words} />
    </>
  );
}
// The frame's layout (C1 §4, §10): skip link, rails, the column with the top bar and main, the bottom bar, and the live region.
