"use client";

import type { ReactNode } from "react";

import { Tabs } from "@/components/ui/tabs";

import { TAB_VALUES, type TabValue } from "../hooks/use-approval-view";
import type { SummaryView } from "../hooks/use-approvals-summary";
import { useTabInView } from "../hooks/use-tab-in-view";
import type { ApprovalWords } from "../lib/approval-words";
import type { ApprovalsSummary } from "../schemas/approval-schema";
import { CountLabel } from "./count-label";

type ApprovalTabsProps = {
  words: ApprovalWords["tabs"];
  tab: TabValue;
  onTab: (value: string) => void;
  summary: SummaryView;
  panels: Readonly<Record<TabValue, ReactNode>>;
};

type CountKey = "waiting_for_you" | "waiting_for_others" | "decided_today";

const COUNT_OF = {
  "waiting-for-you": "waiting_for_you",
  "waiting-for-others": "waiting_for_others",
  "decided-today": "decided_today",
} as const satisfies Record<TabValue, CountKey & keyof ApprovalsSummary>;

const LABEL_OF: Readonly<Record<TabValue, keyof ApprovalWords["tabs"]>> = {
  "waiting-for-you": "waitingForYou",
  "waiting-for-others": "waitingForOthers",
  "decided-today": "decidedToday",
};

export function ApprovalTabs(props: ApprovalTabsProps) {
  const { words, tab, onTab, summary, panels } = props;
  const root = useTabInView(tab, summary.data);
  const items = TAB_VALUES.map((value) => ({
    value,
    label: (
      <CountLabel
        label={words[LABEL_OF[value]]}
        count={summary.data?.[COUNT_OF[value]] ?? null}
        failed={summary.error !== null}
      />
    ),
    content: panels[value],
  }));
  return (
    <Tabs
      ref={root}
      label={words.label}
      items={items}
      value={tab}
      onValueChange={onTab}
      activationMode="automatic"
      className="flex min-w-0 flex-col gap-4"
      listClassName="max-tablet:overflow-x-auto"
    />
  );
}
// E7's three tabs (E7 §4.1, §12): each label with its count from the summary, the selected one in the URL and in view, arrows between them.
