"use client";

import Link from "next/link";

import { MenuItem } from "@/components/overlays/menu-item";
import { Tooltip } from "@/components/overlays/tooltip";
import { targetHref } from "@/lib/navigation";
import { mergeClasses } from "@/lib/styling/variants";

import type { NotificationText } from "../lib/notification-kinds";
import type { NotificationsWords } from "../lib/notification-words";
import type { Notification } from "../schemas/notification-schema";

type NotificationItemProps = {
  item: Notification;
  text: NotificationText;
  words: NotificationsWords;
  workspaceId: string | null;
  onOpen: (item: Notification) => void;
};

const ITEM = "h-auto items-start p-menu-item-pad";

function hrefOf(
  { target, subject_state }: Notification,
  workspaceId: string | null,
): string | null {
  if (!target || subject_state === "gone") return null;
  return targetHref(target, workspaceId);
}

export function NotificationItem({
  item,
  text,
  words,
  workspaceId,
  onOpen,
}: NotificationItemProps) {
  const unread = item.read_at === null;
  const href = hrefOf(item, workspaceId);
  const name = `${text.title}, ${text.line}${unread ? words.unread : ""}`;
  const body = (
    <>
      <span className="flex h-(--text-body--line-height) shrink-0 items-center">
        <span
          aria-hidden="true"
          className={mergeClasses(
            "size-dot rounded-full",
            unread ? "bg-primary" : "bg-transparent",
          )}
        />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className={mergeClasses("line-clamp-2", unread && "font-medium")}>
          {text.title}
        </span>
        <span className="truncate text-meta text-text-muted tabular-nums">
          {text.line}
        </span>
      </span>
    </>
  );
  if (!href) {
    return (
      <Tooltip content={words.goneTooltip}>
        <MenuItem
          aria-disabled="true"
          aria-label={name}
          className={mergeClasses(ITEM, "cursor-not-allowed")}
          onSelect={(event) => event.preventDefault()}
        >
          {body}
        </MenuItem>
      </Tooltip>
    );
  }
  return (
    <MenuItem
      asChild
      aria-label={name}
      className={ITEM}
      onSelect={() => onOpen(item)}
    >
      <Link href={href}>{body}</Link>
    </MenuItem>
  );
}
// One O3 item: the unread dot, the title in 500 while unread and its line; it opens its page here, or stays disabled as gone.
