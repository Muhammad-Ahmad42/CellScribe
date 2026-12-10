"use client";

import type { ReactNode } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { menuGlyph } from "@/components/ui/icons";

import type { FrameModel } from "./frame-model";
import { FrameSheet } from "./frame-sheet";
import type { FrameWords } from "./frame-words";
import { PhoneArea } from "./phone-area";
import { WorkspaceTrigger } from "./workspace-trigger";

type TopBarStartProps = {
  model: FrameModel;
  words: FrameWords;
  switcher?: ReactNode;
};

export function TopBarStart({ model, words, switcher }: TopBarStartProps) {
  const name = model.switcher?.name;
  return (
    <>
      <nav aria-label={words.main} className="hidden tablet:flex laptop:hidden">
        <FrameSheet
          side="start"
          items={model.items}
          words={words}
          trigger={
            <IconButton icon={menuGlyph} iconSize="lg" label={words.openMenu} />
          }
        />
      </nav>
      {switcher ??
        (name ? <WorkspaceTrigger name={name} words={words} /> : null)}
      <PhoneArea label={model.areaLabel} paused={words.paused} />
    </>
  );
}
// The top bar's start (C1 §10, AC15): the tablet's Main navigation, O1 in the page's own scope, and the phone's area label.
