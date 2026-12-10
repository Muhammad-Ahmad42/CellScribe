import { useId } from "react";

import { Card } from "@/components/ui/card";

import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { RecipientLine } from "./recipient-line";

type RecipientsCardProps = {
  recipients: Reply["recipients"];
  words: ReplyWords["recipients"];
  externalShown: boolean;
};

export function RecipientsCard({
  recipients,
  words,
  externalShown,
}: RecipientsCardProps) {
  const headingId = useId();
  const line = { outside: words.outside, external: externalShown };
  return (
    <Card asChild padding="side" className="flex flex-col gap-card-tight">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {words.title}
        </h2>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-meta-list gap-y-2 text-secondary">
          <dt className="text-text-muted">{words.from}</dt>
          <dd>{recipients.from_label}</dd>
          <dt className="text-text-muted">{words.to}</dt>
          <RecipientLine people={recipients.to} {...line} />
          {recipients.cc.length ? (
            <>
              <dt className="text-text-muted">{words.cc}</dt>
              <RecipientLine people={recipients.cc} {...line} />
            </>
          ) : null}
        </dl>
      </section>
    </Card>
  );
}
// F5 recipients (F5 §4.1): From, To and Cc paired in a list; an outside address marked where external sends are on.
