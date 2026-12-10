import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";

import type { OrganisationWorkspacesWords } from "../lib/organisation-workspaces-words";

type WorkspacesEmptyProps = {
  words: OrganisationWorkspacesWords;
  line: string;
  create: { href: string; allowed: boolean };
};

export function WorkspacesEmpty({ words, line, create }: WorkspacesEmptyProps) {
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline py-card-block">
      <span className="font-semibold">{words.empty.title}</span>
      <span className="text-meta text-text-muted">{line}</span>
      <ActionButton
        size="sm"
        asChild
        allowed={create.allowed}
        reason={words.createReason}
      >
        <Link href={create.href}>{words.create}</Link>
      </ActionButton>
    </div>
  );
}
// I1's empty state in its table card (I1 §8; P12): "No workspaces yet", the line, and a small "Create a workspace".
