import Link from "next/link";

import { TextLink } from "@/components/ui/text-link";
import { hrefFor } from "@/lib/navigation";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";

type AddMemberInviteProps = {
  words: WorkspaceAccessWords["form"];
  organisationId: string;
};

export function AddMemberInvite({
  words,
  organisationId,
}: AddMemberInviteProps) {
  return (
    <p className="text-meta text-text-muted">
      {words.someone}{" "}
      <TextLink asChild>
        <Link href={hrefFor("organisation.users", { organisationId })}>
          {words.invite}
        </Link>
      </TextLink>
      {words.inviteEnd}
    </p>
  );
}
// The add form's Mist line (I2 §4): "Someone new? Invite them from Users." with the link to J3, kept behind the unsaved guard.
