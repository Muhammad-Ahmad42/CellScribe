"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useParams } from "next/navigation";

import type { Crumb } from "@/components/layout/breadcrumbs";
import type { NavId } from "@/config/navigation";
import {
  crumbHref,
  crumbsFor,
  tryHrefFor,
  useNavigationAccess,
} from "@/lib/navigation";

import type { ReplyWords } from "../lib/reply-words";

const FROM = ["approvals", "sent-replies", "complaints"] as const;

const MIDDLE: Readonly<
  Record<
    (typeof FROM)[number],
    { id: NavId; title: keyof ReplyWords["crumbs"] }
  >
> = {
  approvals: { id: "approvals.queue", title: "approvals" },
  "sent-replies": { id: "emailAgent.replies", title: "sentReplies" },
  complaints: { id: "emailAgent.complaints", title: "complaints" },
};

export function useReplyCrumbs(
  words: ReplyWords["crumbs"],
  thread: string,
): Crumb[] {
  const [from] = useQueryState("from", parseAsStringLiteral(FROM));
  const params = useParams<Record<string, string>>() ?? {};
  const access = useNavigationAccess();
  const area = crumbsFor("emailAgent.reply")[0];
  const middle = MIDDLE[from ?? "approvals"];
  return [
    {
      label: words.emailAgent,
      href: (area && crumbHref(area, params, access)) ?? undefined,
    },
    {
      label: words[middle.title],
      href: tryHrefFor(middle.id, params) ?? undefined,
    },
    { label: thread },
  ];
}
// F5's crumbs (F5 §1): the Email agent area, then Approvals, Sent replies or Complaints as ?from= names it, then the thread.
