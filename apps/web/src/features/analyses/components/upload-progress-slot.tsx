"use client";

import { createElement, useSyncExternalStore } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import { hasUploads, subscribeUploads } from "../store/uploads-presence";
import type { UploadProgressHostProps } from "./upload-progress-host";

const host = createChunk<UploadProgressHostProps>(
  async () => (await import("./upload-progress-host")).UploadProgressHost,
);

export function UploadProgressSlot(props: UploadProgressHostProps) {
  const { workspaceId } = props;
  const wanted = useSyncExternalStore(
    subscribeUploads,
    () => hasUploads(workspaceId),
    () => false,
  );
  const { view } = useChunk(host, wanted);
  return wanted && view ? createElement(view, props) : null;
}
// O11 in the workspace layout (B77): nothing until this tab makes an uploads store, then O11's host in its own chunk.
