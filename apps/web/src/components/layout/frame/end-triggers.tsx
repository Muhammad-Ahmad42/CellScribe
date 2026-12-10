"use client";

import type { ReactNode } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { circleHelpGlyph } from "@/components/ui/icons";

import { BellTrigger } from "./bell-trigger";
import type { FrameWords } from "./frame-words";

export interface EndSlots {
  help?: ReactNode;
  notifications?: ReactNode;
  userMenu?: ReactNode;
}

type EndTriggersProps = {
  words: FrameWords;
  initials: string | null;
  slots: EndSlots;
};

export function EndTriggers({ words, initials, slots }: EndTriggersProps) {
  return (
    <>
      {slots.help ?? (
        <IconButton
          icon={circleHelpGlyph}
          iconSize="lg"
          label={words.help}
          aria-haspopup="dialog"
        />
      )}
      {slots.notifications ?? <BellTrigger words={words} />}
      {slots.userMenu ??
        (initials ? (
          <IconButton
            avatar={initials}
            label={words.account}
            aria-haspopup="menu"
          />
        ) : null)}
    </>
  );
}
// The top bar's end group: O4, O3 and O2 from their slots, or the plain help, bell and account triggers until they come.
