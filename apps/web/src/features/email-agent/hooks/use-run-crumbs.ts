"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useParams } from "next/navigation";

import type { Crumb } from "@/components/layout/breadcrumbs";
import {
  crumbHref,
  crumbsFor,
  tryHrefFor,
  useNavigationAccess,
} from "@/lib/navigation";

import type { RunWords } from "../lib/run-words";

export function useRunCrumbs(
  words: RunWords["crumbs"],
  subject: string,
): Crumb[] {
  const [from] = useQueryState("from", parseAsStringLiteral(["approvals"]));
  const params = useParams<Record<string, string>>() ?? {};
  const access = useNavigationAccess();
  const area = crumbsFor("emailAgent.emailRun")[0];
  const approvals = from === "approvals";
  const middle = tryHrefFor(
    approvals ? "approvals.queue" : "emailAgent.emails",
    params,
  );
  return [
    {
      label: words.emailAgent,
      href: (area && crumbHref(area, params, access)) ?? undefined,
    },
    {
      label: approvals ? words.approvals : words.emails,
      href: middle ?? undefined,
    },
    { label: subject },
  ];
}
// F3's crumbs (F3 §1): the Email agent area, then Emails or, from E7, Approvals, then the email's subject.
