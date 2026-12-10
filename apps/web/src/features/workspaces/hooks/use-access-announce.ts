"use client";

import { useEffect, useRef, useState } from "react";

import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import type { MembershipsRead } from "./use-memberships";

export function useAccessAnnounce(
  read: MembershipsRead,
  workspace: string | null,
  words: WorkspaceAccessWords,
) {
  const [message, setMessage] = useState("");
  const told = useRef(workspace);
  const { status, data } = read.resource;
  const settled = status === "ready" || status === "empty";
  const count = data?.items.length ?? 0;
  useEffect(() => {
    if (!settled || told.current === workspace) return;
    told.current = workspace;
    setMessage(pluralTemplate(words.page.count, count));
  }, [settled, workspace, count, words.page.count]);
  const showMore = async () => {
    const loaded = await read.showMore();
    if (loaded > 0)
      setMessage(fillTemplate(words.more.loaded, { count: loaded }));
  };
  return { message, showMore: () => void showMore() };
}
// I2's polite announcements (I2 §12): how many people have access after a filter, and how many more "Show more" loaded.
