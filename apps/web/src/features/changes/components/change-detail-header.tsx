"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { metaText } from "../lib/verification-text";
import type { ChangeDetail } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationGatedLink } from "./verification-gated-link";
import { VerificationVerdictPill } from "./verification-verdict-pill";

type ChangeDetailHeaderProps = {
  workspaceId: string;
  change: ChangeDetail;
  zone: string;
  words: VerificationWords;
};

export function ChangeDetailHeader(props: ChangeDetailHeaderProps) {
  const { workspaceId, change, zone, words } = props;
  const summary = displayName(change.summary);
  const crumbs = [
    { label: words.changes, href: hrefFor("changes.list", { workspaceId }) },
    { label: summary },
  ];
  const email = change.email_id ? (
    <VerificationGatedLink
      workspaceId={workspaceId}
      capability="agent_runs.read"
      href={hrefFor("emailAgent.emailRun", {
        workspaceId,
        emailId: change.email_id,
      })}
      words={words}
      className="max-tablet:w-full"
    >
      {words.openEmail}
    </VerificationGatedLink>
  ) : null;
  return (
    <PageHeader
      crumbs={<Breadcrumbs label={words.crumbs} items={crumbs} link={Link} />}
      title={summary}
      marksGap="wide"
      marks={
        change.verdict_state ? (
          <VerificationVerdictPill
            state={change.verdict_state}
            words={words}
            ground
          />
        ) : undefined
      }
      description={metaText(change, zone, words)}
      actions={email}
    />
  );
}
// D10's header (D10 §4): the crumbs to D9, the summary with its verdict pill, the meta line in the zone, and Open the change email.
