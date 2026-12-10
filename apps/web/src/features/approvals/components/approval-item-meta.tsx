import { fillWords } from "@/lib/approvals";

import { clockOf, heldBackText, waitingOf } from "../lib/approval-text";
import type { ApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";
import { SpokenTime } from "./spoken-time";

type ApprovalItemMetaProps = {
  item: Approval;
  words: ApprovalWords;
  zone: string;
  now: number;
};

const DOT = " · ";

export function ApprovalItemMeta({
  item,
  words,
  zone,
  now,
}: ApprovalItemMetaProps) {
  const { card, time } = words;
  const check = item.number_check;
  const waiting = waitingOf(time, item.requested_at, now);
  const built = item.built_at ? clockOf(item.built_at, zone) : null;
  return (
    <span className="text-secondary text-text-muted tabular-nums">
      {check ? fillWords(card.numberCheck, check) : null}
      {check && check.held_back > 0 ? (
        <span className="text-warning">
          {DOT}
          {heldBackText(card, check.held_back)}
        </span>
      ) : null}
      {item.detail ? `${check ? DOT : ""}${item.detail}` : null}
      {built && item.built_at ? (
        <>
          {DOT}
          <SpokenTime
            dateTime={item.built_at}
            shown={fillWords(card.built, { time: built })}
            spoken={fillWords(card.builtName, { time: built, zone })}
          />
        </>
      ) : null}
      {check || item.detail || built ? DOT : null}
      <SpokenTime
        dateTime={waiting.iso}
        shown={fillWords(card.waiting, { time: waiting.short })}
        spoken={fillWords(card.waiting, { time: waiting.long })}
      />
    </span>
  );
}
// A card's meta line (E7 §6, §8): the number check with held-back figures in warning, a detail, the built time and how long it waits.
