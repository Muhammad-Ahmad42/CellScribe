"use client";

import { type ReactNode, useEffect, useState } from "react";

import {
  useSessionActions,
  useSessionStatus,
  useWorkspace,
} from "@/lib/session";

import { createEventHub } from "./event-hub";
import { EventsContext } from "./live-hooks";
import { eventSource, type LiveEventSource } from "./services";
import type { Timers } from "./timers";

export interface EventsProviderProps {
  workspaceId: string;
  children: ReactNode;
  source?: LiveEventSource;
  timers?: Timers;
}

export function EventsProvider({
  workspaceId,
  children,
  source = eventSource,
  timers,
}: EventsProviderProps) {
  const [hub] = useState(() => createEventHub(timers));
  const { refresh, check } = useSessionActions();
  const ended = useSessionStatus().status === "expired";
  const member = useWorkspace(workspaceId) !== null;
  useEffect(
    () => hub.register(["membership.changed"], () => void refresh()),
    [hub, refresh],
  );
  useEffect(() => {
    if (ended || !member) return;
    return hub.connect(source, workspaceId, { onClosed: check });
  }, [hub, source, workspaceId, check, ended, member]);
  return <EventsContext value={hub}>{children}</EventsContext>;
}
// One stream per workspace frame (06 §6.5), only for a membership, closed once the session ends; membership events refresh /v1/me.
