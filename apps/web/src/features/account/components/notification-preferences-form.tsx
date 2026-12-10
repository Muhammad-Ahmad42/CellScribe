"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import type { MeWorkspace } from "@/lib/session";

import { useNotificationPreferencesForm } from "../hooks/use-notification-preferences-form";
import type { useNotificationPreferences } from "../hooks/use-notification-preferences";
import type { PreferencesWords } from "../lib/notification-preferences-words";
import { NotificationPreferencesBanner } from "./notification-preferences-banner";
import { NotificationPreferencesCard } from "./notification-preferences-card";
import { NotificationPreferencesFooter } from "./notification-preferences-footer";
import { NotificationPreferencesRow } from "./notification-preferences-row";

type NotificationPreferencesFormProps = {
  workspace: MeWorkspace;
  read: ReturnType<typeof useNotificationPreferences>;
  words: PreferencesWords;
  access: AccessWords;
};

export function NotificationPreferencesForm(
  props: NotificationPreferencesFormProps,
) {
  const { workspace, read, words, access } = props;
  const { resource } = read;
  const form = useNotificationPreferencesForm({
    workspaceId: workspace.id,
    data: resource.data,
    store: read.store,
    words,
  });
  const refused = form.banner === "forbidden";
  const ready = resource.status === "ready";
  const rows = resource.data?.preferences ?? [];
  return (
    <>
      <NotificationPreferencesBanner banner={form.banner} words={words} />
      <NotificationPreferencesCard
        {...{ resource, words, access }}
        onRetry={read.retry}
      >
        <ul>
          {rows.map((row) => (
            <NotificationPreferencesRow
              key={row.event_kind}
              row={row}
              on={form.values.email[row.event_kind] === true}
              readOnly={form.busy || refused}
              words={words}
              onToggle={form.toggle}
            />
          ))}
        </ul>
      </NotificationPreferencesCard>
      <p className="text-meta text-text-muted">{words.help}</p>
      <NotificationPreferencesFooter
        workspace={workspace.name}
        words={words}
        busy={form.busy}
        canSave={ready && form.dirty && !refused}
        onSave={() => void form.save()}
      />
    </>
  );
}
// J2's form (J2 §4, §7): the save banner, the card of rows with their Switches, the bell's help line and the footer.
