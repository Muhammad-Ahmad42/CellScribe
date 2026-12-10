"use client";

import { showsInPlace } from "@/components/feedback/failed-in-place";

import { useAgentRun } from "../hooks/use-run-reads";
import type { Email } from "../schemas/email-schema";
import { EmailRunFailure } from "./email-run-failure";
import { EmailRunReady, type EmailRunReadyProps } from "./email-run-ready";
import { EmailRunRunError } from "./email-run-run-error";
import { EmailRunSkeleton } from "./email-run-skeleton";

type EmailRunWithRunProps = Omit<EmailRunReadyProps, "run" | "store"> & {
  email: Email;
  runId: string;
};

export function EmailRunWithRun(props: EmailRunWithRunProps) {
  const { email, runId, words, access, workspaceId } = props;
  const { resource, retry, store } = useAgentRun(email.id, runId);
  const { data, error } = resource;
  if (data) return <EmailRunReady {...props} run={data} store={store} />;
  if (showsInPlace(error)) {
    const failure = { workspaceId, page: words.states.page, access };
    return (
      <EmailRunFailure
        {...failure}
        title={words.states.run}
        error={error}
        onRetry={retry}
      />
    );
  }
  if (resource.status === "error") {
    return <EmailRunRunError {...props} error={error} onRetry={retry} />;
  }
  return <EmailRunSkeleton label={words.states.loading} />;
}
// F3's run part (F3 §8): the page once the run is read, A8 or A9 in place, the run's own error beside the email, or the skeleton.
