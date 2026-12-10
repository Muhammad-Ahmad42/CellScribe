"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";

import type { SchedulesWords } from "../lib/schedules-words";
import type { ItemAction, WithheldAction } from "../schemas/schedules-schema";

type SchedulesItemActionsProps = {
  name: string;
  paused: boolean;
  allowed: readonly ItemAction[];
  withheld: readonly WithheldAction[];
  busy: boolean;
  waiting: boolean;
  words: SchedulesWords;
  onEdit: () => void;
  onPause: (paused: boolean) => void;
};

export function SchedulesItemActions(props: SchedulesItemActionsProps) {
  const { name, paused, allowed, withheld, busy, waiting, words } = props;
  const card = words.card;
  const action = paused ? "resume" : "pause";
  const reason = withheld.find((each) => each.action === action)?.reason;
  const label = paused ? card.resume : card.pause;
  const named = fillTemplate(paused ? card.resumeName : card.pauseName, {
    name,
  });
  return (
    <>
      <Button
        kind="secondary"
        size="sm"
        aria-label={fillTemplate(card.editName, { name })}
        onClick={props.onEdit}
      >
        {card.edit}
      </Button>
      <ActionButton
        kind="secondary"
        size="sm"
        allowed={allowed.includes(action) && !waiting}
        reason={reason}
        loading={busy}
        aria-label={named}
        onClick={() => props.onPause(!paused)}
      >
        {label}
      </ActionButton>
    </>
  );
}
// A card's actions (J12 §7): Edit opens the drawer, and Pause or Resume, withheld with the API's reason, busy while its write runs.
