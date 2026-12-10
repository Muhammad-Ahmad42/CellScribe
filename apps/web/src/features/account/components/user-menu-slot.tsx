"use client";

import { type ComponentProps, createElement } from "react";

import { armTrigger } from "@/components/overlays/arm-trigger";
import { useArmedPart } from "@/components/overlays/use-armed-part";
import { IconButton } from "@/components/ui/icon-button";
import { createChunk } from "@/lib/chunks";
import { useMe } from "@/lib/session";

import { initialsOf, type UserMenuWords } from "../lib/user-menu-words";
import type { UserMenu } from "./user-menu";

const menu = createChunk<ComponentProps<typeof UserMenu>>(
  async () => (await import("./user-menu")).UserMenu,
);

type UserMenuSlotProps = { words: UserMenuWords; failed: string };

export function UserMenuSlot({ words, failed }: UserMenuSlotProps) {
  const { armed, arm, view } = useArmedPart(menu, failed);
  const name = useMe()?.user.display_name ?? "";
  const light = (
    <IconButton
      avatar={initialsOf(name)}
      label={words.trigger}
      aria-haspopup="menu"
      {...armTrigger(() => arm(true))}
    />
  );
  if (!armed || !view) return light;
  return createElement(view, { words, defaultOpen: true });
}
// O2 in the top bar (P147, B69): the account button at once, the menu's code on the first opening, a toast if that code fails.
