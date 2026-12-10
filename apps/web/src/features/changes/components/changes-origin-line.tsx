"use client";

import { displayName, fillTemplate } from "@/lib/format";
import { useCan } from "@/lib/session";

import type { ChangesWords } from "../lib/changes-words";
import type { ChangeRow } from "../schemas/changes-schema";
import { ChangesEmailLink } from "./changes-email-link";

type ChangesOriginLineProps = {
  workspaceId: string;
  row: ChangeRow;
  words: ChangesWords;
};

export function ChangesOriginLine(props: ChangesOriginLineProps) {
  const { workspaceId, row, words } = props;
  const allowed = useCan("agent_runs.read");
  const ref = row.ticket_ref ? displayName(row.ticket_ref) : null;
  const lead = ref ? `${ref} · ` : "";
  const { origin } = words;
  if (row.origin === "email") {
    return (
      <span className="text-meta text-text-muted">
        {lead}
        {ref ? origin.fromEmail : origin.fromEmailStart}{" "}
        <ChangesEmailLink
          workspaceId={workspaceId}
          emailId={row.email_id}
          label={origin.emailLink}
          allowed={allowed}
        />
      </span>
    );
  }
  const name = row.registered_by
    ? displayName(row.registered_by.name)
    : origin.agent;
  const template = ref ? origin.byPerson : origin.byPersonStart;
  const line = lead + fillTemplate(template, { name });
  return <span className="text-meta text-text-muted">{line}</span>;
}
// D9's origin line (D9 §6, §7): "CR-2291 · from the change email", linking F3 with agent_runs.read, or "CR-2304 · by Muhammad Aziz".
