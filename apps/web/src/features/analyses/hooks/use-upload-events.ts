"use client";

import { useEffect } from "react";

import { type LiveEvent, useLiveEvent } from "@/lib/realtime";

import type { UploadsActions } from "../store/uploads-state";

const FOLLOWED = ["job.progress", "reset"] as const;

const namesFile = (event: LiveEvent) =>
  event.type === "job.progress" &&
  event.resource_type === "file" &&
  event.resource_id !== null;

export function useUploadEvents(actions: UploadsActions, sending: boolean) {
  useLiveEvent(FOLLOWED, (_, burst) => {
    if (burst.some((event) => event.type === "reset")) {
      actions.followAll();
      return;
    }
    for (const event of burst.filter(namesFile)) {
      if (event.resource_id) void actions.follow(event.resource_id);
    }
  });
  useEffect(() => {
    if (!sending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [sending]);
}
// O11's host follows the files' job.progress events and reset (O11 §6), and keeps the browser's leave warning while bytes are sent.
