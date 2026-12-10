"use client";

import { displayName } from "@/lib/format";

import type { QuarantineWords } from "../lib/quarantine-words";
import type { HeldWrite } from "../store/quarantine-actions";
import { focusHeld } from "./held-focus";
import { useHeldActions } from "./use-held-actions";
import { useHeldEmail } from "./use-held-email";
import { useQuarantine } from "./use-quarantine";
import { useQuarantineQuery } from "./use-quarantine-query";

export function useQuarantineScreen(
  workspaceId: string,
  words: QuarantineWords,
) {
  const query = useQuarantineQuery();
  const hold = useQuarantine(workspaceId);
  const read = useHeldEmail(workspaceId, query.email);
  const { list, refresh } = hold;
  const actions = useHeldActions({
    ...{ workspaceId, list, words, refresh },
    onLeave: query.close,
  });
  const email = read.resource.data;
  const act = (action: HeldWrite) => {
    if (!email) return;
    const address = displayName(email.from.address);
    const canRelease = email.allowed_actions.includes("release");
    void actions.perform(action, { id: email.id, address, canRelease });
  };
  const close = () => {
    focusHeld(query.email);
    query.close();
  };
  return { query, hold, read, actions, act, close };
}
// What F7's page binds together: the address, the held list, the chosen email's read, and its writes with their focus.
