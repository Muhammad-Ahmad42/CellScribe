import {
  dayDistance,
  displayName,
  fillTemplate,
  formatInstantDay,
} from "@/lib/format";

import type { ComplaintWords } from "../lib/complaints-words";
import { timedLine } from "../lib/timed-line";
import type { ComplaintListItem } from "../schemas/complaint-schema";
import { TimedText } from "./timed-text";

type ComplaintCardMetaProps = {
  item: ComplaintListItem;
  words: ComplaintWords;
  zone: string;
  now: number;
  userId: string | null;
};

const DOT = " · ";

function assignedText(
  { assignee }: ComplaintListItem,
  words: ComplaintWords,
  userId: string | null,
) {
  const { card } = words;
  if (!assignee) return card.unassigned;
  if (assignee.id === userId) return card.you;
  return fillTemplate(card.assigned, { name: displayName(assignee.name) });
}

export function ComplaintCardMeta(props: ComplaintCardMetaProps) {
  const { item, words, zone, now, userId } = props;
  const { card } = words;
  const today = dayDistance(item.received_at, now, zone) === "today";
  const day = formatInstantDay(item.received_at, zone);
  const received = timedLine(
    today ? card.received : card.receivedOn,
    item.received_at,
    { day },
  );
  const name = displayName(item.forwarded_by.name ?? item.forwarded_by.address);
  return (
    <span className="text-secondary text-text-muted tabular-nums">
      <TimedText
        line={received}
        zone={zone}
        name={words.reply.release.timeName}
      />
      {DOT}
      {fillTemplate(card.from, { name })}
      {DOT}
      {assignedText(item, words, userId)}
    </span>
  );
}
// A card's meta line (F8 §4.1): when it was received with its zone named, who forwarded it, and whom it is assigned to.
