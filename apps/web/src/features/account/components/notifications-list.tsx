"use client";

import { DropdownMenu } from "radix-ui";

import { MenuItem } from "@/components/overlays/menu-item";
import { Button } from "@/components/ui/button";

import { presentNotification } from "../lib/notification-kinds";
import { fill } from "../lib/fill";
import type { ZoneClock } from "../lib/notification-time";
import type { NotificationsWords } from "../lib/notification-words";
import type { Notification } from "../schemas/notification-schema";
import type { OlderNotifications } from "../store/notifications-store";
import { NotificationItem } from "./notification-item";

type NotificationsListProps = {
  items: Notification[];
  hasOlder: boolean;
  older: OlderNotifications;
  words: NotificationsWords;
  workspaceId: string | null;
  clock: ZoneClock;
  onOpen: (item: Notification) => void;
  onShowOlder: () => void;
};

function olderStatus(older: OlderNotifications, words: NotificationsWords) {
  if (older.status !== "idle" || older.loaded === null) return null;
  const forms = words.older.loaded;
  const form = older.loaded === 1 ? forms.one : forms.other;
  return fill(form, { count: older.loaded });
}

export function NotificationsList({
  items,
  hasOlder,
  older,
  words,
  workspaceId,
  clock,
  onOpen,
  onShowOlder,
}: NotificationsListProps) {
  return (
    <div className="-m-1 flex min-h-0 flex-col gap-menu-stack overflow-y-auto p-1">
      {items.map((item) => (
        <NotificationItem
          key={item.id}
          item={item}
          text={presentNotification(item, words, clock)}
          words={words}
          workspaceId={workspaceId}
          onOpen={onOpen}
        />
      ))}
      {older.status === "error" ? (
        <div className="flex items-center justify-between gap-2 px-menu-item-pad">
          <span className="text-secondary text-text-muted">
            {words.older.failed}
          </span>
          <DropdownMenu.Item
            asChild
            onSelect={(event) => {
              event.preventDefault();
              onShowOlder();
            }}
          >
            <Button size="sm" className="outline-none">
              {words.retry}
            </Button>
          </DropdownMenu.Item>
        </div>
      ) : hasOlder ? (
        <MenuItem
          className="text-primary-text"
          onSelect={(event) => {
            event.preventDefault();
            onShowOlder();
          }}
        >
          {words.showOlder}
        </MenuItem>
      ) : null}
      <span role="status" className="sr-only">
        {olderStatus(older, words)}
      </span>
    </div>
  );
}
// O3's list: the items in the API's order, then Show older notifications, its failure with Retry, and the polite "older loaded" status.
