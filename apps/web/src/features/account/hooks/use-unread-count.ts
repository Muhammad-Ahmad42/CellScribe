"use client";

import { type CountView, useCount } from "@/lib/counts";

import { unreadCountSource } from "../store/unread-count-store";

export function useUnreadCount(enabled = true): CountView {
  return useCount(unreadCountSource, enabled);
}
// Reads the unread notifications: loads once per workspace frame when enabled, refreshes on notification events.
