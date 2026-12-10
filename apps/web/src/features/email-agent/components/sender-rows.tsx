"use client";

import { HideWithheld } from "@/components/ui/hide-withheld";

import type { useSenderList } from "../hooks/use-sender-list";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import type { SenderRowView } from "../lib/sender-row-view";
import { SenderCards } from "./sender-cards";
import { SenderMore } from "./sender-more";
import { SenderTable } from "./sender-table";

type SenderRowsProps = {
  words: AgentSettingsWords["senders"];
  rows: readonly SenderRowView[];
  list: ReturnType<typeof useSenderList>;
  hasMore: boolean;
  allowed: boolean;
  reason?: string;
};

export function SenderRows(props: SenderRowsProps) {
  const { words, list } = props;
  const footer = (
    <SenderMore
      words={words}
      more={list.more}
      hasMore={props.hasMore}
      loaded={list.loaded}
      onMore={() => void list.showMore()}
    />
  );
  const view = {
    words,
    rows: props.rows,
    allowed: props.allowed,
    reason: props.reason,
    footer,
    onRemove: (row: SenderRowView) => void list.remove(row.entry),
  };
  return (
    <HideWithheld when={!props.allowed}>
      <SenderTable {...view} />
      <SenderCards {...view} />
    </HideWithheld>
  );
}
// The allowlist's rows (J10 §4, §10): the table from tablet up and cards on phones, each with the Show more footer.
