import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { EmailRowView } from "../lib/email-row-view";

type EmailSenderProps = { sender: EmailRowView["sender"] };

export function EmailSender({ sender }: EmailSenderProps) {
  return (
    <DeferredTooltip content={sender.address}>
      <span
        tabIndex={0}
        className="block truncate rounded-sm focus-visible:focus-ring"
      >
        <span aria-hidden="true">{sender.name}</span>
        <VisuallyHidden>{sender.full}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// An email's sender (F2 §4): the name or address cut short, with the address in a tooltip and in the accessible name.
