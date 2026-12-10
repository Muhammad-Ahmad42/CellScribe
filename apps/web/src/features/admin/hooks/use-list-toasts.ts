"use client";

import { useEffect } from "react";

import {
  type AccessWords,
  causeLine,
} from "@/components/feedback/access-words";
import { useToast } from "@/lib/toasts";

import type { useWorkspaceInvitations } from "./use-workspace-invitations";

type Read = Pick<
  ReturnType<typeof useWorkspaceInvitations>,
  "resource" | "more"
>;

export function useListToasts(
  { resource, more }: Read,
  failed: string,
  access: AccessWords,
) {
  const { show } = useToast();
  const { error } = resource;
  const held = resource.data !== null && more.status !== "error";
  useEffect(() => {
    if (!error) return;
    const waits = error.kind === "rate_limited";
    if (!waits && !held) return;
    const message = waits ? causeLine(error, access) : failed;
    show({ tone: "alert", message });
  }, [error, held, failed, access, show]);
}
// B6's alert toasts (B6 §8): a 429 on the list, and a reload that failed while the rows already read stay.
