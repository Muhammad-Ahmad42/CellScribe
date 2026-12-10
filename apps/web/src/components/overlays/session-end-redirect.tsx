"use client";

import { useSessionEndRedirect } from "./use-session-end-redirect";

export function SessionEndRedirect() {
  useSessionEndRedirect();
  return null;
}
// Sends an idle, limited or lost session to A6 with returnTo while O14's dialog is not loaded yet.
