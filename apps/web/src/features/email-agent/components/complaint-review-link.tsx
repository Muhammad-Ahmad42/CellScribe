"use client";

import { hrefFor } from "@/lib/navigation";

import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";
import { BannerLink } from "./banner-link";

type ComplaintReviewLinkProps = {
  complaint: Complaint;
  words: ComplaintWords;
  workspaceId: string;
};

export function ComplaintReviewLink(props: ComplaintReviewLinkProps) {
  const { complaint, words, workspaceId } = props;
  const { approval, draft } = complaint;
  const decides = approval?.allowed_actions.includes("approve") ?? false;
  if (complaint.state !== "waiting_for_approval" || !decides || !draft) {
    return null;
  }
  const href = hrefFor(
    "emailAgent.reply",
    { workspaceId, replyId: draft.reply_id },
    { from: "complaints" },
  );
  return <BannerLink href={href}>{words.view.review}</BannerLink>;
}
// "Review the reply" in the waiting banner (F8 §7): opens F5 for someone whose approval allows a decision, and nobody else.
