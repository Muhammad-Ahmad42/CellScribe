"use client";

import { calendarClockGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";

import { kindLabelOf, metaOf, pausedLineOf } from "../lib/schedules-text";
import type { SchedulesWords } from "../lib/schedules-words";
import type { Schedule } from "../schemas/schedules-schema";
import { SchedulesItemActions } from "./schedules-item-actions";
import { SchedulesItemCard } from "./schedules-item-card";
import { SchedulesNext } from "./schedules-next";

export type ItemCardProps<T> = {
  item: T;
  workspaceId: string;
  words: SchedulesWords;
  zone: string;
  now: number;
  canReports: boolean;
  busy: boolean;
  waiting: boolean;
  onEdit: () => void;
  onPause: (paused: boolean) => void;
};

export function ScheduleCard(props: ItemCardProps<Schedule>) {
  const { item, words, zone, now, workspaceId, canReports } = props;
  const paused = item.paused_at !== null;
  const last = item.last_report;
  const lastHref =
    last && canReports
      ? hrefFor("reports.preview", { workspaceId, reportId: last.id })
      : null;
  const pausedLine = pausedLineOf(item, zone, words);
  return (
    <SchedulesItemCard
      icon={calendarClockGlyph}
      label={kindLabelOf(item, words)}
      paused={paused}
      stateWords={words.card}
      title={item.name}
      meta={metaOf(item, words)}
      next={
        <SchedulesNext
          label={words.card.next}
          {...{ words, zone, now }}
          first={pausedLine ?? { at: item.next_due_at, template: "{time}" }}
          second={{
            at: last?.sent_at ?? null,
            template: words.card.lastSent,
            href: lastHref,
          }}
        />
      }
      onOpen={props.onEdit}
      actions={
        <SchedulesItemActions
          name={item.name}
          paused={paused}
          allowed={item.allowed_actions}
          withheld={item.withheld_actions}
          busy={props.busy}
          waiting={props.waiting}
          words={words}
          onEdit={props.onEdit}
          onPause={props.onPause}
        />
      }
    />
  );
}
// J12's schedule card (J12 §4, §8): its kind, state, name, when, cover, list and formats; the next send or who paused it; the last report.
