"use client";

import type { ComponentProps } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { bellGlyph } from "@/components/ui/icons";
import { fillCount } from "@/lib/counts";

import { useUnreadCount } from "../hooks/use-unread-count";

export interface NotificationsWords {
  label: string;
  unread: string;
  notLoaded: string;
}

type NotificationsTriggerProps = Omit<
  ComponentProps<typeof IconButton>,
  "icon" | "label" | "dot" | "avatar"
> & {
  words: NotificationsWords;
  enabled?: boolean;
};

export function NotificationsTrigger({
  words,
  enabled = true,
  ...button
}: NotificationsTriggerProps) {
  const view = useUnreadCount(enabled);
  const label =
    view.kind === "error"
      ? words.notLoaded
      : view.kind === "some"
        ? fillCount(words.unread, view.count)
        : words.label;
  return (
    <IconButton
      {...button}
      icon={bellGlyph}
      iconSize="lg"
      label={label}
      dot={view.kind === "some"}
    />
  );
}
// The bell of the top bar: a dot above 0 unread, named with the count, forwarding its props so a menu can use it as a trigger.
