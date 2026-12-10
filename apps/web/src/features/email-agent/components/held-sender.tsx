import { displayName, fillTemplate } from "@/lib/format";

import { heldTimeText } from "../lib/held-time";
import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantinedEmail } from "../schemas/quarantine-schema";
import { IncomingTime } from "./incoming-time";

type HeldSenderProps = {
  email: QuarantinedEmail;
  words: QuarantineWords;
  zone: string;
  now: number;
};

export function HeldSender({ email, words, zone, now }: HeldSenderProps) {
  const { from, received_at } = email;
  const time = heldTimeText(received_at, zone, now, words.panel);
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
      <span className="flex min-w-0 flex-col">
        <bdi className="font-semibold wrap-anywhere">
          {displayName(from.address)}
        </bdi>
        {from.display_name ? (
          <span className="text-secondary wrap-anywhere text-text-muted">
            {fillTemplate(words.shownAs, {
              name: displayName(from.display_name),
            })}
          </span>
        ) : null}
      </span>
      <IncomingTime at={received_at} shown={time.shown} full={time.full} />
    </div>
  );
}
// The panel's sender (F7 §4.2): the address first, `Shown as "{name}"` under it and the time; no avatar from an untrusted name.
