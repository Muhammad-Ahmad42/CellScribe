"use client";

import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type { MoreState } from "../store/sender-allowlist-store";

type SenderMoreProps = {
  words: AgentSettingsWords["senders"];
  more: MoreState;
  hasMore: boolean;
  loaded: string;
  onMore: () => void;
};

export function SenderMore({
  words,
  more,
  hasMore,
  loaded,
  onMore,
}: SenderMoreProps) {
  return (
    <div className="flex flex-col gap-2 pt-3">
      {more.status === "error" ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 text-secondary"
        >
          <span>{words.moreFailed}</span>
          <Button type="button" kind="tertiary" size="sm" onClick={onMore}>
            {words.retry}
          </Button>
        </div>
      ) : null}
      {hasMore && more.status !== "error" ? (
        <Button
          type="button"
          kind="tertiary"
          size="sm"
          className="self-start"
          loading={more.status === "loading"}
          onClick={onMore}
        >
          {words.more}
        </Button>
      ) : null}
      <VisuallyHidden role="status">{loaded}</VisuallyHidden>
    </div>
  );
}
// The allowlist's footer (J10 §7): Show more senders while another page exists, its inline failure with Retry, and the count loaded.
