"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { HideWithheld } from "@/components/ui/hide-withheld";
import type { RejectWords } from "@/lib/approvals";
import { useMinuteClock } from "@/lib/clock/use-minute-clock";

import { useApprovalView } from "../hooks/use-approval-view";
import type { SummaryView } from "../hooks/use-approvals-summary";
import { useApprovalsZone } from "../hooks/use-approvals-zone";
import { useCanDecide } from "../hooks/use-can-decide";
import { useRejectOpener } from "../hooks/use-reject-opener";
import { useSendOpener } from "../hooks/use-send-opener";
import type { ApprovalWords } from "../lib/approval-words";
import { ApprovalPanels } from "./approval-panels";
import { QueueReject } from "./queue-reject";
import { QueueSend } from "./queue-send";

type ApprovalsMainProps = {
  words: ApprovalWords;
  access: AccessWords;
  reject: RejectWords;
  summary: SummaryView;
};

export function ApprovalsMain(props: ApprovalsMainProps) {
  const { words, access, reject, summary } = props;
  const view = useApprovalView();
  const now = useMinuteClock();
  const times = { now, ...useApprovalsZone(words.time.zone, now) };
  const opener = useRejectOpener();
  const sender = useSendOpener();
  const decides = useCanDecide();
  return (
    <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
      {decides ? null : (
        <ViewOnlyBanner lead={words.states.viewOnlyLead}>
          {words.states.viewOnly}
        </ViewOnlyBanner>
      )}
      <HideWithheld when={!decides}>
        <ApprovalPanels
          {...{ words, access, view, summary, times }}
          onReject={opener.open}
          onSend={sender.open}
        />
      </HideWithheld>
      <QueueSend
        words={words}
        reject={reject}
        type={view.type}
        sending={sender.sending}
        onDone={sender.done}
      />
      <QueueReject
        words={words}
        reject={reject}
        type={view.type}
        rejecting={opener.rejecting}
        onDone={opener.done}
      />
    </div>
  );
}
// E7's list column (E7 §4.1): the view-only banner, the tabs and their panels in the URL, and O7 for a card's Reject.
