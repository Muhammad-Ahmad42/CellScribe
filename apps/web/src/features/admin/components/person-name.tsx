"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";

type PersonNameProps = {
  name: string;
  email: string;
  you: string | null;
};

export function PersonName({ name, email, you }: PersonNameProps) {
  const { text, tip } = useCutText();
  return (
    <span className="flex min-w-0 flex-col">
      <span className="flex min-w-0 items-baseline">
        <Tooltip content={name} describes={false} {...tip}>
          <span
            ref={text}
            tabIndex={0}
            className="block min-w-0 truncate rounded-sm font-medium focus-visible:focus-ring"
          >
            {name}
          </span>
        </Tooltip>
        {you ? (
          <span className="shrink-0 whitespace-pre text-text-muted">{you}</span>
        ) : null}
      </span>
      <span className="text-secondary wrap-anywhere text-text-muted">
        {email}
      </span>
    </span>
  );
}
// A person in J3's table (J3 §4): the name cut with a Tooltip that opens on focus too, " · you" on your row, and the email under it.
