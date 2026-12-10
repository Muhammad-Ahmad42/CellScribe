"use client";

import { bellGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import { pausedLineOf, ruleTitleOf } from "../lib/schedules-text";
import type { AlertRule } from "../schemas/schedules-schema";
import type { ItemCardProps } from "./schedule-card";
import { SchedulesItemActions } from "./schedules-item-actions";
import { SchedulesItemCard } from "./schedules-item-card";
import { SchedulesNext } from "./schedules-next";

export function AlertRuleCard(props: ItemCardProps<AlertRule>) {
  const { item, words, zone, now } = props;
  const paused = item.paused_at !== null;
  const title = ruleTitleOf(item, words);
  const to = fillTemplate(words.schedules.to, {
    list: item.recipient_list.name,
  });
  const meta = paused ? to : `${words.rules.checked} · ${to}`;
  return (
    <SchedulesItemCard
      icon={bellGlyph}
      label={words.rules.label}
      paused={paused}
      stateWords={words.card}
      title={title}
      meta={meta}
      next={
        <SchedulesNext
          label={words.card.lastSentLabel}
          {...{ words, zone, now }}
          first={{ at: item.last_fired_at, template: "{time}" }}
          second={pausedLineOf(item, zone, words)}
        />
      }
      onOpen={props.onEdit}
      actions={
        <SchedulesItemActions
          name={title}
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
// J12's alert rule card (J12 §4, §8): the group, KPI, condition and limit, its list, when it last sent, and who paused it.
