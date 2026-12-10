"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import type { useApprovalView } from "../hooks/use-approval-view";
import type { SummaryView } from "../hooks/use-approvals-summary";
import type { ApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";
import { ApprovalTabs } from "./approval-tabs";
import { TablePanel } from "./table-panel";
import { WaitingForYouPanel } from "./waiting-for-you-panel";

type ApprovalPanelsProps = {
  words: ApprovalWords;
  access: AccessWords;
  view: ReturnType<typeof useApprovalView>;
  summary: SummaryView;
  times: { zone: string; zoneName: string; now: number };
  onReject: (item: Approval, trigger: HTMLElement) => void;
  onSend: (item: Approval, neighbour: string | null) => void;
};

function panelsOf(props: ApprovalPanelsProps) {
  const { words, access, view, summary, times, onReject, onSend } = props;
  const shared = { words, access, ...times };
  return {
    "waiting-for-you": (
      <WaitingForYouPanel
        {...shared}
        summary={summary.data}
        type={view.type}
        onType={view.chooseType}
        onShowOthers={() => view.chooseTab("waiting-for-others")}
        onReject={onReject}
        onSend={onSend}
      />
    ),
    "waiting-for-others": <TablePanel {...shared} view="waiting_for_others" />,
    "decided-today": <TablePanel {...shared} view="decided_today" />,
  };
}

export function ApprovalPanels(props: ApprovalPanelsProps) {
  const { words, access, view, summary } = props;
  const failed = summary.error ? (
    <PartError
      title={words.states.errorTitle}
      error={summary.error}
      access={access}
      onRetry={summary.retry}
    />
  ) : null;
  const panels = failed
    ? {
        "waiting-for-you": failed,
        "waiting-for-others": failed,
        "decided-today": failed,
      }
    : panelsOf(props);
  return (
    <ApprovalTabs
      words={words.tabs}
      tab={view.tab}
      onTab={view.chooseTab}
      summary={summary}
      panels={panels}
    />
  );
}
// E7's tabs with their panels (E7 §4.1, §8): the cards and the two tables, or the error with Retry in each when the summary failed.
