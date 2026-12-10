"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";

import { useChangesAnnouncement } from "../hooks/use-changes-announcement";
import type { ChangesScreen } from "../hooks/use-changes-screen";
import type { ChangesWords } from "../lib/changes-words";
import { ChangesBody } from "./changes-body";
import { ChangesVerdictChips } from "./changes-verdict-chips";

type ChangesPanelProps = {
  workspaceId: string;
  screen: ChangesScreen;
  words: ChangesWords;
  access: AccessWords;
};

export function ChangesPanel({
  workspaceId,
  screen,
  words,
  access,
}: ChangesPanelProps) {
  const { query, changes, list, zone } = screen;
  const { resource } = changes;
  const fresh = resource.data;
  const heard = useChangesAnnouncement(fresh, screen.key, words);
  const loading = resource.status === "loading" || !list;
  const shown = fresh ?? (resource.status === "error" ? null : list);
  return (
    <>
      <ChangesVerdictChips
        counts={list?.counts ?? null}
        verdict={query.verdict}
        words={words}
        onChoose={query.chooseVerdict}
      />
      <Card
        padding="none"
        className="flex flex-col overflow-hidden"
        aria-busy={loading && resource.status !== "error" ? true : undefined}
      >
        <ChangesBody
          {...{ workspaceId, zone, words, access, resource }}
          list={shown}
          more={changes.more}
          filtered={Boolean(query.verdict)}
          canRegister={screen.canRegister}
          onShowAll={() => query.chooseVerdict(null)}
          onRegister={screen.openForm}
          onRetry={changes.retry}
          onMore={changes.showMore}
        />
      </Card>
      <p role="status" className="sr-only">
        {heard}
      </p>
    </>
  );
}
// D9's chips and table card (D9 §4): the verdict chips over every change, the body in its state, and the one polite line.
