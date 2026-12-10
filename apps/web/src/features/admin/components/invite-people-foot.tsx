import type { RefObject } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { plusGlyph } from "@/components/ui/icons";

import type { InviteWords } from "../lib/invite-words";
import { InviteSummary } from "./invite-summary";

type InvitePeopleFootProps = {
  words: InviteWords;
  addRef: RefObject<HTMLButtonElement | null>;
  full: boolean;
  people: number;
  invitations: number;
  status: string;
  busy: boolean;
  onAdd: () => void;
};

export function InvitePeopleFoot(props: InvitePeopleFootProps) {
  const { words, addRef, full, people, invitations, status, onAdd } = props;
  const { busy } = props;
  return (
    <>
      <ActionButton
        ref={addRef}
        kind="tertiary"
        size="sm"
        icon={plusGlyph}
        className="-ms-3 self-start"
        allowed={!full && !busy}
        reason={busy ? words.sending : words.addLimit}
        onClick={onAdd}
      >
        {words.add}
      </ActionButton>
      <InviteSummary {...{ words, people, invitations }} />
      <span role="status" className="sr-only">
        {status}
      </span>
    </>
  );
}
// O12's foot (O12 §4): "Add a person", disabled at 20 rows with its reason, the count and help lines, and the one polite status.
