"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";

import { useChangesScreen } from "../hooks/use-changes-screen";
import type { ChangesWords } from "../lib/changes-words";
import { ChangesHeader } from "./changes-header";
import { ChangesJudgingCard } from "./changes-judging-card";
import { ChangesPanel } from "./changes-panel";
import { ChangesRegisterForm } from "./changes-register-form";

export type ChangesPageProps = {
  workspaceId: string;
  words: ChangesWords;
  access: AccessWords;
};

export function ChangesPage({ workspaceId, words, access }: ChangesPageProps) {
  const screen = useChangesScreen(workspaceId);
  const { error } = screen.changes.resource;
  if (showsInPlace(error)) {
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  return (
    <>
      <ChangesHeader
        zone={screen.zone}
        words={words}
        formOpen={screen.formOpen}
        canRegister={screen.canRegister}
        withheld={screen.withheld}
        onRegister={screen.openForm}
      />
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          {screen.formOpen ? (
            <ChangesRegisterForm
              workspaceId={workspaceId}
              words={words}
              onClose={screen.closeForm}
              onRegistered={screen.registered}
            />
          ) : null}
          <ChangesPanel {...{ workspaceId, screen, words, access }} />
        </div>
        <ChangesJudgingCard
          words={words}
          className="grow basis-detail-side max-wide:basis-full wide:max-w-detail-side-wide"
        />
      </div>
    </>
  );
}
// D9 Changes (D9 §4): the header, the register form when open, the verdict chips and table, and the side card; A8 or A9 in place.
