"use client";

import { type ComponentProps, createElement } from "react";

import { armTrigger } from "@/components/overlays/arm-trigger";
import { useArmedPart } from "@/components/overlays/use-armed-part";
import { createChunk } from "@/lib/chunks";
import { useCountWanted } from "@/lib/frame";

import type { NotificationsWords } from "../lib/notification-words";
import type { NotificationsMenu } from "./notifications-menu";
import { NotificationsTrigger } from "./notifications-trigger";

const menu = createChunk<ComponentProps<typeof NotificationsMenu>>(
  async () => (await import("./notifications-menu")).NotificationsMenu,
);

type NotificationsSlotProps = { words: NotificationsWords; failed: string };

export function NotificationsSlot({ words, failed }: NotificationsSlotProps) {
  const { armed, arm, view } = useArmedPart(menu, failed);
  const wanted = useCountWanted("unread");
  const light = (
    <NotificationsTrigger
      words={words.trigger}
      enabled={wanted}
      aria-haspopup="menu"
      {...armTrigger(() => arm(true))}
    />
  );
  if (!armed || !view) return light;
  return createElement(view, { words, defaultOpen: true });
}
// O3 in the top bar (P147, B69): the bell and its unread count at once, the menu on the first opening, a toast if that code fails.
