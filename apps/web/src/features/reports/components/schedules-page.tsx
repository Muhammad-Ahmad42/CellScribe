"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";

import { useSchedulesScreen } from "../hooks/use-schedules-screen";
import type { SchedulesWords } from "../lib/schedules-words";
import { SchedulesBody } from "./schedules-body";
import { SchedulesDrawer } from "./schedules-drawer";
import { SchedulesHeader } from "./schedules-header";

export type SchedulesPageProps = {
  workspaceId: string;
  words: SchedulesWords;
  access: AccessWords;
};

export function SchedulesPage(props: SchedulesPageProps) {
  const { workspaceId, words, access } = props;
  const screen = useSchedulesScreen(workspaceId, words);
  const { page, create } = screen;
  const { error, data } = page.schedules.resource;
  if (showsInPlace(error) && !data) {
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  return (
    <>
      <SchedulesHeader
        workspaceId={workspaceId}
        words={words}
        fromSetup={page.fromSetup}
        create={create}
      />
      {create.viewOnly ? (
        <ViewOnlyBanner lead={words.viewOnly.lead}>
          {words.viewOnly.line}
        </ViewOnlyBanner>
      ) : null}
      <SchedulesBody {...props} screen={screen} />
      <SchedulesDrawer {...screen.drawer} />
    </>
  );
}
// J12 Schedules and alert rules (J12 §4, §8): the header, the view-only banner, both tabs with their cards, the drawer, or A8 in place.
