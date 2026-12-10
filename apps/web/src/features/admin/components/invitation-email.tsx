"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";

type InvitationEmailProps = { email: string };

export function InvitationEmail({ email }: InvitationEmailProps) {
  const { text, tip } = useCutText();
  return (
    <Tooltip content={email} describes={false} {...tip}>
      <span
        ref={text}
        tabIndex={0}
        className="block truncate rounded-sm font-medium focus-visible:focus-ring"
      >
        {email}
      </span>
    </Tooltip>
  );
}
// An invitation's address in the table (B6 §4): cut short with the full address in a Tooltip, which opens on focus too.
