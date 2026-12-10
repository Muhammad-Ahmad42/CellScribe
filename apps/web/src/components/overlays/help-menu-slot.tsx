"use client";

import { type ComponentProps, createElement } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { circleHelpGlyph } from "@/components/ui/icons";
import { createChunk } from "@/lib/chunks";

import { armTrigger } from "./arm-trigger";
import type { HelpMenu } from "./help-menu";
import type { HelpMenuWords } from "./help-menu-words";
import { useArmedPart } from "./use-armed-part";

const menu = createChunk<ComponentProps<typeof HelpMenu>>(
  async () => (await import("./help-menu")).HelpMenu,
);

type HelpMenuSlotProps = { words: HelpMenuWords; failed: string };

export function HelpMenuSlot({ words, failed }: HelpMenuSlotProps) {
  const { armed, arm, view } = useArmedPart(menu, failed);
  const light = (
    <IconButton
      icon={circleHelpGlyph}
      iconSize="lg"
      label={words.trigger}
      aria-haspopup="dialog"
      {...armTrigger(() => arm(true))}
    />
  );
  if (!armed || !view) return light;
  return createElement(view, { words, defaultOpen: true });
}
// O4 in the top bar (P147, B69): its help button at once, the popover's code on the first opening, a toast if that code fails.
