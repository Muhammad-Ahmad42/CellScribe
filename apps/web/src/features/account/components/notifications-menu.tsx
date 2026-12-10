"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useId, useState } from "react";

import { Menu } from "@/components/overlays/menu";
import { MenuItem } from "@/components/overlays/menu-item";
import { MenuSeparator } from "@/components/overlays/menu-separator";
import { slidersHorizontalGlyph } from "@/components/ui/icons";
import { now } from "@/lib/clock";
import { hrefFor } from "@/lib/navigation";
import { useWorkspace } from "@/lib/session";
import type { Resource } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import { useNotifications } from "../hooks/use-notifications";
import { fill } from "../lib/fill";
import { zoneOffset } from "../lib/notification-time";
import type { NotificationsWords } from "../lib/notification-words";
import type { NotificationList } from "../store/notifications-store";
import {
  type ListState,
  NotificationListState,
} from "./notification-list-state";
import { NotificationsHead } from "./notifications-head";
import { NotificationsList } from "./notifications-list";
import { NotificationsTrigger } from "./notifications-trigger";

export type NotificationsMenuProps = {
  words: NotificationsWords;
  defaultOpen?: boolean;
};

function listStateOf(
  workspaceId: string | null,
  resource: Resource<NotificationList>,
): ListState | null {
  if (!workspaceId) return { kind: "noWorkspace" };
  if (resource.data)
    return resource.data.items.length ? null : { kind: "empty" };
  if (resource.status === "error" && resource.error) {
    return { kind: "error", error: resource.error };
  }
  return resource.status === "empty" ? { kind: "empty" } : { kind: "loading" };
}

export function NotificationsMenu({
  words,
  defaultOpen = false,
}: NotificationsMenuProps) {
  const notifications = useNotifications();
  const { workspaceId, resource } = notifications;
  const workspace = useWorkspace(workspaceId ?? "");
  const { show } = useToast();
  const [open, setOpen] = useState(defaultOpen);
  const loadOpened = useEffectEvent(() => notifications.open());
  useEffect(() => {
    if (defaultOpen) loadOpened();
  }, [defaultOpen]);
  const zoneId = useId();
  const clock = { zone: workspace?.time_zone ?? "UTC", now: now() };
  const items = resource.data?.items ?? [];
  const markAll = async () => {
    const upTo = items
      .map((item) => item.created_at)
      .toSorted()
      .at(-1);
    if (!upTo || (await notifications.markAllRead(upTo))) return;
    const retry = { label: words.retry, onAct: () => void markAll() };
    show({ tone: "alert", message: words.markAllFailed, action: retry });
  };
  const state = listStateOf(workspaceId, resource);
  const search: Record<string, string> = workspaceId
    ? { workspace: workspaceId }
    : {};
  return (
    <Menu
      trigger={
        <NotificationsTrigger
          words={words.trigger}
          enabled={workspaceId !== null}
          iconSize="lg"
        />
      }
      label={words.title}
      describedBy={zoneId}
      align="end"
      wide
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) notifications.open();
      }}
      className="max-w-(--radix-dropdown-menu-content-available-width) overflow-hidden"
    >
      <span id={zoneId} hidden>
        {fill(words.zone, { zone: clock.zone, offset: zoneOffset(clock) })}
      </span>
      <NotificationsHead
        title={words.title}
        markAllLabel={words.markAllRead}
        showMarkAll={items.some((item) => item.read_at === null)}
        onMarkAll={() => void markAll()}
      />
      {state ? (
        <NotificationListState
          state={state}
          words={words}
          onRetry={notifications.retry}
        />
      ) : (
        <NotificationsList
          items={items}
          hasOlder={resource.data?.nextCursor != null}
          older={notifications.older}
          words={words}
          workspaceId={workspaceId}
          clock={clock}
          onOpen={(item) => {
            if (item.read_at === null) void notifications.markRead(item.id);
          }}
          onShowOlder={() => void notifications.showOlder()}
        />
      )}
      <MenuSeparator />
      <MenuItem asChild icon={slidersHorizontalGlyph}>
        <Link href={hrefFor("account.notifications", {}, search)}>
          {words.preferences}
        </Link>
      </MenuItem>
    </Menu>
  );
}
// O3 (Navigation board): the bell opens the 360 menu of notifications with Mark all read, Show older and the preferences link.
