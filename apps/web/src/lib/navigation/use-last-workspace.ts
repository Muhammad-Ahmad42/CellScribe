"use client";

import { useSyncExternalStore } from "react";

import { lastWorkspaceFrom } from "./start";

const noSubscription = () => () => undefined;
const fromCookie = () => lastWorkspaceFrom(document.cookie);
const onServer = () => null;

export function useLastWorkspace(): string | null {
  return useSyncExternalStore(noSubscription, fromCookie, onServer);
}
// The last workspace's ID from its cookie (06 §3.3): nothing on the server, the cookie on the client, unchanged until a reload.
