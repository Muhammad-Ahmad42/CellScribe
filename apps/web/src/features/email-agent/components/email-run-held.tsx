"use client";

import { fillTemplate } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame";

import { useReplyZone } from "../hooks/use-reply-zone";
import type { ReplyWords } from "../lib/reply-words";
import { heldSteps, stepViews } from "../lib/run-steps";
import type { RunWords } from "../lib/run-words";
import type { Email } from "../schemas/email-schema";
import { EmailRunHeader } from "./email-run-header";
import { EmailRunLayout } from "./email-run-layout";
import { EmailRunMessage } from "./email-run-message";
import { GateChecksCard } from "./gate-checks-card";
import { HeldRunBanner } from "./held-run-banner";
import { RunStepsCard } from "./run-steps-card";

type EmailRunHeldProps = {
  email: Email;
  workspaceId: string;
  words: RunWords;
  replyWords: ReplyWords;
};

export function EmailRunHeld(props: EmailRunHeldProps) {
  const { email, workspaceId, words, replyWords } = props;
  const { zone, now } = useReplyZone(workspaceId);
  useDocumentTitle(
    fillTemplate(words.crumbs.document, { page: words.message.heldTitle }),
  );
  const reason = email.hold ? words.holds[email.hold.reason] : "";
  const steps = stepViews(heldSteps(email, reason), {
    run: null,
    words,
    you: false,
  });
  const head = (
    <>
      <EmailRunHeader
        email={email}
        run={null}
        words={words}
        needsRoles={replyWords.actions.needsRoles}
        workspaceId={workspaceId}
        zone={zone}
        rerunning={false}
        onRerun={() => undefined}
      />
      <HeldRunBanner {...{ email, words, zone, workspaceId }} />
    </>
  );
  const main = (
    <>
      <EmailRunMessage
        {...{ email, words, zone, now, workspaceId }}
        incoming={replyWords.incoming}
      />
      <GateChecksCard email={email} words={words} zone={zone} />
    </>
  );
  const aside = (
    <RunStepsCard
      steps={steps}
      words={words}
      zone={zone}
      pausedAt={null}
      onRefresh={() => undefined}
      focusRef={null}
    />
  );
  return <EmailRunLayout head={head} main={main} aside={aside} />;
}
// F3 for an email held at the gate (F3 §4.2): the message and its gate checks, the hold banner, and Received then the failed gate; no run.
