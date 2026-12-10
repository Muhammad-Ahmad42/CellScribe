"use client";

import { useParams } from "next/navigation";

import type { Crumb } from "@/components/layout/breadcrumbs";
import {
  crumbHref,
  crumbsFor,
  tryHrefFor,
  useNavigationAccess,
} from "@/lib/navigation";

import type { ReplyWords } from "../lib/reply-words";

export function useComplaintCrumbs(
  words: ReplyWords["crumbs"],
  place: string,
): Crumb[] {
  const params = useParams<Record<string, string>>() ?? {};
  const access = useNavigationAccess();
  const area = crumbsFor("emailAgent.complaints")[0];
  return [
    {
      label: words.emailAgent,
      href: (area && crumbHref(area, params, access)) ?? undefined,
    },
    {
      label: words.complaints,
      href: tryHrefFor("emailAgent.complaints", params) ?? undefined,
    },
    { label: place },
  ];
}
// F8's crumbs (F8 §4.2): the Email agent area, Complaints (back to the list), then the place.
