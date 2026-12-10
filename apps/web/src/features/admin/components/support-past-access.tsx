"use client";

import { Button } from "@/components/ui/button";

import type { Clock } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { SupportAccess } from "../schemas/support-grants-schema";
import { SupportPastCards } from "./support-past-cards";
import { SupportPastTable } from "./support-past-table";

type SupportPastAccessProps = {
  workspaceId: string;
  access: SupportAccess;
  clock: Clock;
  meId: string | null;
  words: ServiceHealthWords;
  loadingMore: boolean;
  onMore: () => void;
};

export function SupportPastAccess(props: SupportPastAccessProps) {
  const { access, words, loadingMore, onMore } = props;
  if (access.past.length === 0) return null;
  const shared = { ...props, grants: access.past };
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-card-heading">{words.past.title}</h3>
      <SupportPastTable {...shared} />
      <SupportPastCards {...shared} />
      {access.pastCursor ? (
        <Button
          size="sm"
          kind="tertiary"
          className="-ms-3 self-start"
          loading={loadingMore}
          disabled={loadingMore}
          onClick={onMore}
        >
          {words.past.more}
        </Button>
      ) : null}
    </div>
  );
}
// J21's Past access (J21 §4.2): a compact table, cards on a phone, newest first, and "Show more past access" while more remain.
