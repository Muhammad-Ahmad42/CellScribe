"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import type { RejectWords } from "@/lib/approvals";

import { useEmail, useRunWorkspace } from "../hooks/use-run-reads";
import type { ReplyWords } from "../lib/reply-words";
import type { RunWords } from "../lib/run-words";
import { EmailRunFailure } from "./email-run-failure";
import { EmailRunHeld } from "./email-run-held";
import { EmailRunSkeleton } from "./email-run-skeleton";
import { EmailRunWithRun } from "./email-run-with-run";

export type EmailRunPageProps = {
  emailId: string;
  words: RunWords;
  replyWords: ReplyWords;
  access: AccessWords;
  reject: RejectWords;
};

export function EmailRunPage(props: EmailRunPageProps) {
  const { emailId, words, replyWords, access, reject } = props;
  const workspaceId = useRunWorkspace();
  const { resource, retry } = useEmail(emailId);
  const { data, error } = resource;
  if (!data && resource.status === "error") {
    const failure = { workspaceId, page: words.states.page, access };
    return (
      <EmailRunFailure
        {...failure}
        title={words.states.email}
        error={error}
        onRetry={retry}
      />
    );
  }
  if (!data || !workspaceId) {
    return <EmailRunSkeleton label={words.states.loading} />;
  }
  if (!data.run_id) {
    return (
      <EmailRunHeld {...{ workspaceId, words, replyWords }} email={data} />
    );
  }
  return (
    <EmailRunWithRun
      {...{ workspaceId, words, replyWords, access, reject }}
      email={data}
      runId={data.run_id}
    />
  );
}
// F3 Email run (F3 §4): reads the email, then its run; a held email shows without one, and a failed read shows A8, A9 or its error.
