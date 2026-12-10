"use client";

import { useId } from "react";

import { Switch } from "@/components/ui/switch";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate } from "@/lib/format";

import type { PreferencesWords } from "../lib/notification-preferences-words";
import type { NotificationPreference } from "../schemas/notification-preferences-schema";

type NotificationPreferencesRowProps = {
  row: NotificationPreference;
  on: boolean;
  readOnly: boolean;
  words: PreferencesWords;
  onToggle: (kind: string, on: boolean) => void;
};

export function NotificationPreferencesRow(
  props: NotificationPreferencesRowProps,
) {
  const { row, on, readOnly, words, onToggle } = props;
  const id = useId();
  const event = words.events[row.event_kind];
  const still = readOnly || row.locked;
  const note = row.locked ? words.locked : event.help;
  const described = [`${id}-line`, note ? `${id}-note` : null, `${id}-state`];
  return (
    <li className="flex items-center justify-between gap-4 border-t border-border px-card-inline py-3 first:border-t-0">
      <div className="flex min-w-0 flex-col gap-stack-text">
        <span className="font-medium">{event.name}</span>
        <span id={`${id}-line`} className="text-meta text-text-muted">
          {event.line}
        </span>
        {note ? (
          <span id={`${id}-note`} className="text-meta text-text-muted">
            {note}
          </span>
        ) : null}
      </div>
      <Switch
        checked={on || row.locked}
        aria-label={fillTemplate(words.channel, { event: event.name })}
        aria-describedby={described.filter(Boolean).join(" ")}
        aria-disabled={still || undefined}
        onCheckedChange={(next) =>
          still ? undefined : onToggle(row.event_kind, next)
        }
        className="aria-disabled:cursor-not-allowed"
      />
      <VisuallyHidden id={`${id}-state`}>
        {on || row.locked ? words.on : words.off}
      </VisuallyHidden>
    </li>
  );
}
// One J2 row (J2 §4, §12): the event's name and line, its note, and its email Switch, held on when locked and still while saving.
