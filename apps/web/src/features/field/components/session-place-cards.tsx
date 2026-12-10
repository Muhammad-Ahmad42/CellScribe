import { fillTemplate } from "@/lib/format";

import { SessionPickButton } from "./session-pick-button";
import { SessionPlaceCard } from "./session-place-card";
import type { SessionPlacesTableProps } from "./session-places-table";

export function SessionPlaceCards(props: SessionPlacesTableProps) {
  const { rows, route, words, selectedId, onPick } = props;
  return (
    <ul
      aria-label={route ? words.places.captionRoute : words.places.caption}
      className="flex flex-col gap-2 px-4 pb-4 tablet:hidden"
    >
      {rows.map((row) => (
        <li key={row.id}>
          <SessionPlaceCard
            {...{ row, words }}
            selected={row.id === selectedId}
          >
            {row.number === null ? (
              <span className="font-semibold tabular-nums">{row.time}</span>
            ) : (
              <SessionPickButton
                label={fillTemplate(words.places.point, { n: row.number })}
                onPick={() => onPick(row.id)}
              />
            )}
          </SessionPlaceCard>
        </li>
      ))}
    </ul>
  );
}
// K14's places as cards on a phone (K14 §10): one list item each, the table hiding at the same width.
