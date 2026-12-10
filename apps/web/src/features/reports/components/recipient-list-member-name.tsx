"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { Pill } from "@/components/ui/pill";
import { displayName } from "@/lib/format";

import type { RecipientListWords } from "../lib/recipient-list-words";
import type { ListMember } from "../schemas/recipient-list-admin-schema";

type RecipientListMemberNameProps = {
  member: ListMember;
  words: RecipientListWords["drawer"];
};

export function RecipientListMemberName({
  member,
  words,
}: RecipientListMemberNameProps) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {member.name ? (
        <span>{displayName(member.name)}</span>
      ) : (
        <span title={words.noName}>
          <span aria-hidden="true">{words.dash}</span>
          <span className="sr-only">{words.noName}</span>
        </span>
      )}
      {member.opted_out ? (
        <Tooltip content={words.optedOutTip}>
          <Pill size="sm" tone="neutral" tabIndex={0}>
            {words.optedOut}
          </Pill>
        </Tooltip>
      ) : null}
    </span>
  );
}
// A member's name in J11's drawer (J11 §6): the name, or a dash with "No name given", and "Opted out" with its tooltip (P125).
