"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { useZoneClock } from "@/lib/reads";

import { useEmails } from "../hooks/use-emails";
import { useEmailsQuery } from "../hooks/use-emails-query";
import type { EmailsWords } from "../lib/emails-words";
import { EmailsFailure } from "./emails-failure";
import { EmailsPanel } from "./emails-panel";

export type EmailsPageProps = {
  workspaceId: string;
  words: EmailsWords;
  access: AccessWords;
};

export function EmailsPage({ workspaceId, words, access }: EmailsPageProps) {
  const query = useEmailsQuery();
  const emails = useEmails(workspaceId, query.filters);
  const clock = useZoneClock(workspaceId);
  const { error } = emails.resource;
  if (showsInPlace(error)) {
    const failure = { workspaceId, page: words.title, title: words.error };
    return (
      <EmailsFailure
        {...failure}
        {...{ error, access }}
        onRetry={emails.retry}
      />
    );
  }
  return (
    <>
      <PageHeader title={words.title} description={words.line} />
      <EmailsPanel {...{ workspaceId, words, access, clock, query, emails }} />
    </>
  );
}
// F2 Emails (F2 §4): the plain header and the emails frame; A8 or A9 in place on a 403 or 404.
