"use client";

import { type RefObject, useState } from "react";

import { fillTemplate } from "@/lib/format";

import type { useWorkspaceInvitations } from "./use-workspace-invitations";

type Read = Pick<ReturnType<typeof useWorkspaceInvitations>, "showMore">;

export function useShowMore(
  read: Read,
  words: string,
  list: RefObject<HTMLElement | null>,
) {
  const [loaded, setLoaded] = useState("");
  const showMore = async () => {
    const count = await read.showMore();
    if (count > 0) setLoaded(fillTemplate(words, { count }));
    requestAnimationFrame(() => {
      if (document.activeElement !== document.body) return;
      list.current?.focus({ preventScroll: true });
    });
  };
  return { loaded, showMore };
}
// B6's "Show more" (B6 §7): the new rows announced, and focus kept near them when the last page takes the button away.
