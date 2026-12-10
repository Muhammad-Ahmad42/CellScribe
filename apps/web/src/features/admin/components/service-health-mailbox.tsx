import { RuleRow } from "@/components/ui/rule-row";
import { hrefFor } from "@/lib/navigation";

import { type Clock, clockText, momentText } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { HealthMailbox } from "../schemas/service-health-schema";
import { ServiceHealthLink } from "./service-health-link";

type ServiceHealthMailboxProps = {
  workspaceId: string;
  mailbox: HealthMailbox;
  clock: Clock;
  words: ServiceHealthWords;
};

export function ServiceHealthMailbox(props: ServiceHealthMailboxProps) {
  const { workspaceId, mailbox, clock, words } = props;
  const rows = words.mailbox;
  const last = mailbox.last_received_at;
  return (
    <>
      <dl className="flex flex-col">
        <RuleRow
          described
          item={rows.address}
          approver={<span className="wrap-anywhere">{mailbox.address}</span>}
        />
        <RuleRow
          described
          item={rows.lastEmail}
          approver={last ? momentText(last, clock, words) : words.dash}
        />
        {mailbox.state === "connected" ? null : (
          <RuleRow
            described
            item={rows.since}
            approver={clockText(mailbox.state_since, clock)}
          />
        )}
      </dl>
      <ServiceHealthLink
        href={hrefFor("settings.dataSources", { workspaceId })}
        capability="sources.read"
        className="-ms-3 mt-auto self-start"
      >
        {rows.link}
      </ServiceHealthLink>
    </>
  );
}
// J21's Mailbox card body (J21 §4.1): the address, the last email, and since when when it is paused or disconnected.
