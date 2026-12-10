"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { AppError } from "@/lib/errors";

import { useReplyZone } from "../hooks/use-reply-zone";
import type { ReplyWords } from "../lib/reply-words";
import type { RunWords } from "../lib/run-words";
import type { Email } from "../schemas/email-schema";
import { EmailRunHeader } from "./email-run-header";
import { EmailRunLayout } from "./email-run-layout";
import { EmailRunMessage } from "./email-run-message";
import { GateChecksCard } from "./gate-checks-card";

type EmailRunRunErrorProps = {
  email: Email;
  workspaceId: string;
  words: RunWords;
  replyWords: ReplyWords;
  access: AccessWords;
  error: AppError | null;
  onRetry: () => void;
};

export function EmailRunRunError(props: EmailRunRunErrorProps) {
  const { email, workspaceId, words, replyWords, access } = props;
  const { zone, now } = useReplyZone(workspaceId);
  const head = (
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
  );
  const main = (
    <>
      <EmailRunMessage
        {...{ email, words, zone, now, workspaceId }}
        incoming={replyWords.incoming}
      />
      <GateChecksCard email={email} words={words} zone={zone} />
      <PartError
        title={words.states.run}
        error={props.error}
        access={access}
        onRetry={props.onRetry}
      />
    </>
  );
  return <EmailRunLayout head={head} main={main} aside={null} />;
}
// F3 when only its run fails to load (F3 §8): the message and gate checks stay, one error takes the place of the run's cards.
