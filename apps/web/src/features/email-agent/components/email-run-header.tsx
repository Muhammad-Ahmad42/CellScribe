"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { displayName } from "@/lib/format";
import { useRunCrumbs } from "../hooks/use-run-crumbs";
import { emailStateLook } from "../lib/email-state-look";
import type { RunWords } from "../lib/run-words";
import { timedLine } from "../lib/timed-line";
import type { AgentRun } from "../schemas/agent-run-schema";
import type { Email } from "../schemas/email-schema";
import { EmailStatePill } from "./email-state-pill";
import { RunHeaderActions } from "./run-header-actions";
import { TimedText } from "./timed-text";

type EmailRunHeaderProps = {
  email: Email;
  run: AgentRun | null;
  words: RunWords;
  needsRoles: string;
  workspaceId: string;
  zone: string;
  rerunning: boolean;
  onRerun: () => void;
};

export function EmailRunHeader(props: EmailRunHeaderProps) {
  const { email, run, words, zone, workspaceId } = props;
  const subject = displayName(email.subject);
  const crumbs = useRunCrumbs(words.crumbs, subject);
  const status = run?.status ?? email.state;
  const sure = run?.classification.confidence;
  const template = sure && run ? words.header.meta : words.header.metaHeld;
  const line = timedLine(
    template,
    email.received_at,
    sure && run
      ? {
          type: words.emailTypes[run.classification.email_type] ?? "",
          word: sure.word,
          pct: sure.pct,
        }
      : {},
  );
  return (
    <PageHeader
      title={subject}
      crumbs={
        <Breadcrumbs label={words.crumbs.label} items={crumbs} link={Link} />
      }
      marks={
        <EmailStatePill
          look={emailStateLook(status)}
          word={words.stateWords[status] ?? status}
        />
      }
      description={
        <TimedText line={line} zone={zone} name={words.header.timeName} />
      }
      actions={
        run ? (
          <RunHeaderActions
            run={run}
            words={words}
            needsRoles={props.needsRoles}
            workspaceId={workspaceId}
            rerunning={props.rerunning}
            onRerun={props.onRerun}
          />
        ) : null
      }
    />
  );
}
// F3's header (F3 §4.1): the crumbs, the subject, the email's state pill, the type and confidence with the time received, and the actions.
