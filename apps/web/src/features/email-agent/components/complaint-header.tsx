"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import { useComplaintCrumbs } from "../hooks/use-complaint-crumbs";
import { incomingTimeText } from "../lib/reply-time";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";
import { ComplaintStatePill } from "./complaint-pills";

type ComplaintHeaderProps = {
  complaint: Complaint;
  words: ComplaintWords;
  workspaceId: string;
  zone: string;
  now: number;
};

export function ComplaintHeader(props: ComplaintHeaderProps) {
  const { complaint, words, workspaceId, zone, now } = props;
  const crumbs = useComplaintCrumbs(words.reply.crumbs, complaint.label);
  const canRun = useCan("agent_runs.read");
  const { header } = words.reply;
  const time = incomingTimeText(
    complaint.received_at,
    zone,
    now,
    words.reply.incoming,
  );
  const meta = fillTemplate(words.view.meta, {
    pct: String(complaint.type_confidence_pct),
    time: time.shown,
  });
  const run = canRun ? (
    <Button asChild kind="tertiary">
      <Link
        href={hrefFor("emailAgent.emailRun", {
          workspaceId,
          emailId: complaint.email_id,
        })}
      >
        {header.openRun}
        <Icon glyph={chevronRightGlyph} />
      </Link>
    </Button>
  ) : (
    <ActionButton
      allowed={false}
      reason={header.noRun}
      kind="tertiary"
      trailingIcon={chevronRightGlyph}
    >
      {header.openRun}
    </ActionButton>
  );
  return (
    <PageHeader
      title={complaint.label}
      crumbs={
        <Breadcrumbs
          label={words.reply.crumbs.label}
          items={crumbs}
          link={Link}
        />
      }
      marks={<ComplaintStatePill state={complaint.state} words={words} />}
      description={meta}
      actions={run}
    />
  );
}
// F8's header (F8 §4.2): the crumbs, the place as the title with the state Pill, the type confidence and time, and "Open the email run".
