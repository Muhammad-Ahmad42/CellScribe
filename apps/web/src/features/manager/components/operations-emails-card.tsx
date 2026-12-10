"use client";

import { useId } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";
import { useCan } from "@/lib/session";

import { typeRows } from "../lib/operations-emails";
import type { OperationsWords } from "../lib/operations-words";
import type { Operations } from "../schemas/operations-schema";
import { OperationsEmailsHead } from "./operations-emails-head";
import { OperationsEmailsList } from "./operations-emails-list";
import { OperationsEmailsTable } from "./operations-emails-table";
import { OperationsPart } from "./operations-part";

type EmailsCardProps = {
  workspaceId: string;
  view: Operations;
  words: OperationsWords;
  access: PartErrorWords;
  onRetry: () => void;
};

const FRAME = "min-w-0 grow-2 basis-split-main flex-col overflow-hidden";

export function OperationsEmailsCard(props: EmailsCardProps) {
  const { workspaceId, view, words, access, onRetry } = props;
  const titleId = useId();
  const canOpen = useCan("threads.read", { workspaceId });
  const emails = view.emails.value;
  const rows = emails ? typeRows(emails, words, { workspaceId, canOpen }) : [];
  return (
    <OperationsPart
      part={view.emails}
      title={words.loadFailed}
      className={FRAME}
      {...{ access, onRetry }}
    >
      <Card asChild padding="none" className={`flex ${FRAME}`}>
        <section aria-labelledby={titleId}>
          <OperationsEmailsHead
            {...{ workspaceId, words, titleId }}
            canOpen={canOpen}
          />
          <OperationsEmailsTable rows={rows} words={words} />
          <OperationsEmailsList rows={rows} />
        </section>
      </Card>
    </OperationsPart>
  );
}
// H3's Emails by type card (H3 §4): the head with "Open emails", the table, and the phone cards.
