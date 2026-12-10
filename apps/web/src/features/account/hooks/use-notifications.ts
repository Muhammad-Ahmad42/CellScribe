"use client";

import { useMemo } from "react";
import { useStore } from "zustand";

import { type Count, useCountStore } from "@/lib/counts";
import { useCountWanted } from "@/lib/frame";
import { useLiveEvent } from "@/lib/realtime";
import { useSessionScope } from "@/lib/session";
import {
  type ResourceStore,
  useScopedStore,
  useShallowStore,
} from "@/lib/store";
import * as z from "@/lib/zod";

import {
  lowerCount,
  markAllRead,
  markRead,
  showOlder,
} from "../store/notification-actions";
import {
  createNotificationsStore,
  createOlderNotificationsStore,
  NOTIFICATIONS_KEY,
  type NotificationsStore,
  OLDER_NOTIFICATIONS_KEY,
  type OlderNotificationsStore,
} from "../store/notifications-store";
import { unreadCountSource } from "../store/unread-count-store";

const workspaceIdSchema = z.uuid();
const EVENTS = ["notification.created", "notification.read", "reset"] as const;

function useWorkspaceId(): string | null {
  const scope = useSessionScope();
  const wanted = useCountWanted("unread");
  if (!wanted || !scope || !("workspaceId" in scope)) return null;
  const parsed = workspaceIdSchema.safeParse(scope.workspaceId);
  return parsed.success ? parsed.data : null;
}

function actionsFor(
  list: NotificationsStore,
  older: OlderNotificationsStore,
  counts: ResourceStore<Count>,
  workspaceId: string | null,
) {
  const id = workspaceId ?? "";
  return {
    open: () => {
      if (!workspaceId) return;
      const state = list.getState();
      void (state.resource.status === "idle" ? state.load() : state.refresh());
    },
    retry: () => void list.getState().refresh(),
    showOlder: () => showOlder(list, older, id),
    markRead: async (notificationId: string) => {
      const outcome = await markRead(list, id, notificationId);
      if (outcome.ok) lowerCount(counts, 1);
    },
    markAllRead: async (upTo: string) => {
      const outcome = await markAllRead(list, id, upTo);
      if (outcome.ok) lowerCount(counts, outcome.count);
      return outcome.ok;
    },
  };
}

export function useNotifications() {
  const workspaceId = useWorkspaceId();
  const ws = workspaceId ?? "none";
  const list = useScopedStore(`${NOTIFICATIONS_KEY}:${ws}`, () =>
    createNotificationsStore(workspaceId ?? ""),
  );
  const older = useScopedStore(
    `${OLDER_NOTIFICATIONS_KEY}:${ws}`,
    createOlderNotificationsStore,
  );
  const counts = useCountStore(unreadCountSource, workspaceId);
  useLiveEvent(EVENTS, () => {
    const state = list.getState();
    if (state.resource.status !== "idle") void state.refresh();
  });
  const resource = useShallowStore(list, (state) => state.resource);
  const olderState = useStore(older);
  const actions = useMemo(
    () => actionsFor(list, older, counts, workspaceId),
    [list, older, counts, workspaceId],
  );
  return { workspaceId, resource, older: olderState, ...actions };
}
// O3's selector hook: the list for the scope's workspace when it is a membership, live refreshes, and actions that lower the unread count.
