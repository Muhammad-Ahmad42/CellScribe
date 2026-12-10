"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";

import { useNotificationPreferences } from "../hooks/use-notification-preferences";
import { usePreferencesWorkspace } from "../hooks/use-preferences-workspace";
import type { PreferencesWords } from "../lib/notification-preferences-words";
import { NotificationPreferencesForm } from "./notification-preferences-form";
import { NotificationPreferencesNoWorkspace } from "./notification-preferences-no-workspace";
import { NotificationPreferencesWorkspace } from "./notification-preferences-workspace";

export type NotificationPreferencesPageProps = {
  words: PreferencesWords;
  access: AccessWords;
};

export function NotificationPreferencesPage({
  words,
  access,
}: NotificationPreferencesPageProps) {
  const place = usePreferencesWorkspace();
  const { chosen } = place;
  const read = useNotificationPreferences(chosen?.id ?? null);
  const { error } = read.resource;
  if (chosen && showsInPlace(error)) {
    const page = words.title;
    return (
      <FailedInPlace workspaceId={chosen.id} {...{ page, error, access }} />
    );
  }
  const header = <PageHeader title={words.title} description={words.line} />;
  if (!place.ready) return header;
  if (!chosen) {
    return (
      <>
        {header}
        <NotificationPreferencesNoWorkspace
          words={words.noWorkspace}
          organisationId={place.organisationId}
        />
      </>
    );
  }
  return (
    <>
      {header}
      <NotificationPreferencesWorkspace
        label={words.workspace}
        workspaces={place.workspaces}
        chosen={chosen}
        onChoose={(id) => void place.choose(id)}
      />
      <NotificationPreferencesForm
        key={chosen.id}
        {...{ workspace: chosen, read, words, access }}
      />
    </>
  );
}
// J2 Notification preferences (J2 §4): the header, the Workspace field, then the form; no workspace yet, or A8 or A9 in place.
