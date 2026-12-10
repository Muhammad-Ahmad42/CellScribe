"use client";

import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";
import { useHeadingFocus } from "@/lib/focus/use-heading-focus";
import { useCan, useMe } from "@/lib/session";

import { useComplaintAnnouncements } from "../hooks/use-complaint-announcements";
import { useComplaintEditor } from "../hooks/use-complaint-editor";
import { useComplaintSend } from "../hooks/use-complaint-send";
import { useReplyZone } from "../hooks/use-reply-zone";
import { type ApprovalRule, complaintBannerOf } from "../lib/complaint-banner";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";
import type { ComplaintStore } from "../store/complaint-store";
import { ComplaintAside } from "./complaint-aside";
import { ComplaintBanner } from "./complaint-banner";
import { ComplaintHeader } from "./complaint-header";
import { ComplaintMain } from "./complaint-main";
import { ComplaintMarks } from "./complaint-marks";
import { ComplaintReviewLink } from "./complaint-review-link";

export type ComplaintViewProps = {
  complaint: Complaint;
  store: ComplaintStore;
  workspaceId: string;
  words: ComplaintWords;
  rule: ApprovalRule | null;
};

export function ComplaintView(props: ComplaintViewProps) {
  const { complaint, store, workspaceId, words, rule } = props;
  const focus = useHeadingFocus("view");
  const userId = useMe()?.user.id ?? null;
  const canReply = useCan("complaints.reply");
  const { zone, now } = useReplyZone(workspaceId);
  const live = useComplaintAnnouncements(complaint, words);
  const editor = useComplaintEditor({
    store,
    draft: complaint.draft,
    workspaceId,
    words: words.reply,
    announce: live.announce,
  });
  const send = useComplaintSend(
    store,
    workspaceId,
    words,
    live.announce,
    editor.clear,
  );
  const form = complaintBannerOf(complaint, rule, words);
  const shared = { complaint, words, zone, now };
  return (
    <div ref={focus} className="contents [&_h1]:outline-none">
      <ComplaintHeader {...shared} workspaceId={workspaceId} />
      {canReply ? null : (
        <ViewOnlyBanner lead={words.view.viewOnlyLead}>
          {words.view.viewOnly}
        </ViewOnlyBanner>
      )}
      {form ? (
        <ComplaintBanner
          form={form}
          zone={zone}
          timeName={words.reply.release.timeName}
          action={<ComplaintReviewLink {...shared} workspaceId={workspaceId} />}
        />
      ) : null}
      <ComplaintMarks complaint={complaint} words={words} zone={zone} />
      <div className="flex flex-wrap items-start gap-page-region">
        <ComplaintMain
          {...shared}
          userId={userId}
          editor={editor}
          pending={send.pending}
          onSend={() => void send.send()}
        />
        <ComplaintAside {...shared} />
      </div>
      <span role="status" className="sr-only">
        {live.message}
      </span>
    </div>
  );
}
// F8's complaint view (F8 §4.2): the header and banners, the complaint, what was found and the draft, the aside, and one polite line.
