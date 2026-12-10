"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { sendIsHeld } from "@/lib/external-sends";

import { useApprovalList } from "../hooks/use-approval-list";
import { useReviewHref } from "../hooks/use-review-href";
import { useWaitingDecisions } from "../hooks/use-waiting-decisions";
import { focusAfterLeaving, neighbourOf } from "../lib/focus-after";
import type { ApprovalWords } from "../lib/approval-words";
import { APPROVALS_PAGE_SIZE } from "../lib/list-sizes";
import type {
  Approval,
  ApprovalsSummary,
  ApprovalSubjectType,
} from "../schemas/approval-schema";
import { ApprovalItemCard } from "./approval-item-card";
import { ApprovalTypeChips } from "./approval-type-chips";
import { ShowMore } from "./show-more";
import { WaitingBody } from "./waiting-body";

export type WaitingForYouPanelProps = {
  words: ApprovalWords;
  access: AccessWords;
  summary: ApprovalsSummary | null;
  type: ApprovalSubjectType | null;
  onType: (type: ApprovalSubjectType | null) => void;
  onShowOthers: () => void;
  onReject: (item: Approval, trigger: HTMLElement) => void;
  onSend: (item: Approval, neighbour: string | null) => void;
  zone: string;
  now: number;
};

export function WaitingForYouPanel(props: WaitingForYouPanelProps) {
  const { words, summary, type, onType, onReject, zone, now } = props;
  const key = {
    view: "waiting_for_you" as const,
    type,
    limit: APPROVALS_PAGE_SIZE,
  };
  const list = useApprovalList(key);
  const decisions = useWaitingDecisions(words, key);
  const hrefOf = useReviewHref();
  const items = list.resource.data?.items ?? [];
  const approve = async (item: Approval) => {
    const neighbour = neighbourOf(items, item.id);
    if (item.subject_type === "external_reply") {
      return sendIsHeld(item.subject_type)
        ? undefined
        : props.onSend(item, neighbour);
    }
    const outcome = await decisions.approve(item);
    if (outcome?.ok) focusAfterLeaving(neighbour);
  };
  const pendingOf = (item: Approval) =>
    decisions.pending?.id === item.id ? decisions.pending.kind : null;
  return (
    <div className="flex flex-col gap-3">
      <ApprovalTypeChips
        words={words}
        summary={summary}
        type={type}
        onType={onType}
      />
      <WaitingBody
        {...props}
        resource={list.resource}
        changed={decisions.changed}
        onRetry={list.retry}
      >
        {items.map((item) => (
          <ApprovalItemCard
            key={item.id}
            item={item}
            words={words}
            zone={zone}
            now={now}
            href={hrefOf(item)}
            pending={pendingOf(item)}
            locked={decisions.pending !== null}
            onApprove={(each) => void approve(each)}
            onReject={onReject}
          />
        ))}
      </WaitingBody>
      <ShowMore
        words={words}
        access={props.access}
        more={list.more}
        hasMore={Boolean(list.resource.data?.nextCursor)}
        onMore={list.showMore}
      />
    </div>
  );
}
// E7's first tab (E7 §4.1, §8): the type chips, one card per item waiting for the person, its states and "Show more".
