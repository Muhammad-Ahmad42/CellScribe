import type { OutgoingRecipient, SendText } from "@/lib/approvals";
import { displayName } from "@/lib/format";

import { SendPeople } from "./send-people";

type SendRecipientsProps = {
  to: readonly OutgoingRecipient[];
  cc: readonly OutgoingRecipient[];
  subject: string;
  words: SendText;
};

export function SendRecipients({
  to,
  cc,
  subject,
  words,
}: SendRecipientsProps) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-mark-row text-secondary">
      <dt className="text-text-muted">{words.to}</dt>
      <SendPeople people={to} words={words} />
      {cc.length > 0 ? (
        <>
          <dt className="text-text-muted">{words.cc}</dt>
          <SendPeople people={cc} words={words} />
        </>
      ) : null}
      <dt className="text-text-muted">{words.subject}</dt>
      <dd className="min-w-0 wrap-anywhere">
        <bdi>{displayName(subject)}</bdi>
      </dd>
    </dl>
  );
}
// O6's recipients (O6 §4): To, Cc and Subject as a definition list, each outside recipient followed by its small warning pill.
