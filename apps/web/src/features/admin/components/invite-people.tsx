"use client";

import { createElement, useEffect } from "react";

import { createChunk, useChunk } from "@/lib/chunks";
import { useToast } from "@/lib/toasts";

import type { InvitePeopleProps } from "../hooks/use-invite-people";

export type { InvitePeopleProps };

const dialog = createChunk<InvitePeopleProps>(async () => {
  const { InvitePeopleDialog } = await import("./invite-people-dialog");
  return InvitePeopleDialog;
});

export function InvitePeople(props: InvitePeopleProps) {
  const { view, error } = useChunk(dialog);
  const { show } = useToast();
  const { onClose, words } = props;
  useEffect(() => {
    if (!error) return;
    show({ tone: "alert", message: words.chunkFailed });
    onClose();
  }, [error, show, onClose, words.chunkFailed]);
  return view ? createElement(view, props) : null;
}
// O12 Invite people (O12 §3), opened by B6 now and J3 later: its code loads when it opens (P147), and a failed load says so and closes.
