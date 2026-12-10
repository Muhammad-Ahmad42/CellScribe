"use client";

import {
  type ButtonHTMLAttributes,
  cloneElement,
  type ComponentProps,
  createElement,
  type ReactElement,
} from "react";

import { useArmedPart } from "@/components/overlays/use-armed-part";
import { createChunk } from "@/lib/chunks";
import { wakeMotion } from "@/lib/motion/motion-gate";

import type { FrameItem } from "./frame-model";
import type { FrameWords } from "./frame-words";
import type { MenuSheet } from "./menu-sheet";

const sheet = createChunk<ComponentProps<typeof MenuSheet>>(
  async () => (await import("./menu-sheet")).MenuSheet,
);

type FrameSheetProps = {
  side: "start" | "bottom";
  items: readonly FrameItem[];
  words: FrameWords;
  trigger: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>;
};

export function FrameSheet({ side, items, words, trigger }: FrameSheetProps) {
  const { armed, arm, view } = useArmedPart(sheet, words.menuFailed);
  const light = cloneElement(trigger, {
    "aria-haspopup": "dialog",
    "aria-expanded": false,
    onClick: () => {
      wakeMotion();
      arm(true);
    },
  });
  if (!armed || !view) return light;
  return createElement(view, { side, items, words, trigger });
}
// The menu sheet's trigger (C1 §10, P147, B69): a plain button until its first press loads the sheet, or a toast says it could not.
