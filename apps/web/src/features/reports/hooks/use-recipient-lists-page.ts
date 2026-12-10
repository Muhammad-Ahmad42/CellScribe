"use client";

import { useState } from "react";

import { useZoneClock } from "@/lib/reads";
import { useCan, useFlag, useMe } from "@/lib/session";

import { focusLater } from "../lib/recipient-list-focus";
import type { LineContext } from "../lib/recipient-list-lines";
import type { RecipientListWords } from "../lib/recipient-list-words";
import { useMoreFailureToast } from "./use-more-failure-toast";
import { useRecipientListIndex } from "./use-recipient-list-index";
import { useRecipientListsQuery } from "./use-recipient-lists-query";

function useLineContext(
  workspaceId: string,
  words: RecipientListWords,
): LineContext {
  const { zone, now } = useZoneClock(workspaceId);
  const meId = useMe()?.user.id ?? null;
  return { words, zone, now, meId };
}

const moreToast = (words: RecipientListWords, onRetry: () => void) => ({
  message: words.moreFailed,
  retryLabel: words.retry,
  onRetry,
});

export function useRecipientListsPage(
  workspaceId: string,
  words: RecipientListWords,
) {
  const query = useRecipientListsQuery();
  const index = useRecipientListIndex(workspaceId);
  const context = useLineContext(workspaceId, words);
  const externalOn = useFlag("external_sends");
  const [creating, setCreating] = useState(false);
  useMoreFailureToast(index.more.error, moreToast(words, index.showMore));
  const rows = (index.resource.data?.rows ?? []).filter(
    (row) => externalOn || row.audience !== "external",
  );
  const close = () => {
    const from = query.listId;
    setCreating(false);
    if (query.listId || query.changeId) query.close();
    if (from) focusLater(`#recipient-list-${from}`);
  };
  const created = (listId: string) => {
    setCreating(false);
    void index.refresh();
    query.open(listId);
  };
  const canManage = useCan("recipient_lists.manage");
  return {
    query,
    index,
    context,
    rows,
    canManage,
    externalOn,
    creating,
    setCreating,
    close,
    created,
  };
}
// J11's page controls: the address, the lists without external ones before V1 (P80), the person's capabilities, open, create and close.
