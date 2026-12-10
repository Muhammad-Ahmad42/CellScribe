"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";

import type { PersonContact } from "../schemas/workspace-access-schema";

type PersonNameProps = {
  person: PersonContact;
  you: string | null;
};

export function PersonName({ person, you }: PersonNameProps) {
  const { text, tip } = useCutText();
  const name = person.display_name;
  return (
    <span className="flex min-w-0 flex-col">
      <Tooltip content={name} describes={false} {...tip}>
        <span
          ref={text}
          tabIndex={-1}
          data-access-control="name"
          className="block truncate rounded-sm font-medium outline-none focus-visible:focus-ring"
        >
          {name}
          {you ? (
            <span className="font-normal text-text-muted">{you}</span>
          ) : null}
        </span>
      </Tooltip>
      <span className="text-secondary wrap-anywhere text-text-muted">
        {person.email}
      </span>
    </span>
  );
}
// A person in I2's table (I2 §4): the name at 500, cut short with a Tooltip, " · you" on one's own rows, the email under it.
