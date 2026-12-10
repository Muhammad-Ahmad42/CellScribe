import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";

import type { PlaceRow } from "../lib/session-rows";
import type { SessionWords } from "../lib/session-words";
import { SessionValue } from "./session-value";

type SessionPlaceCardProps = {
  row: PlaceRow;
  words: SessionWords;
  selected: boolean;
  children: ReactNode;
};

export function SessionPlaceCard(props: SessionPlaceCardProps) {
  const { row, words, selected, children } = props;
  const dash = words.dash;
  return (
    <Card
      tone="flat"
      nested
      aria-current={selected || undefined}
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <span className="flex flex-wrap items-center gap-2">
        {children}
        {row.number === null ? null : (
          <span className="text-secondary text-text-muted tabular-nums">
            {row.time}
          </span>
        )}
      </span>
      <SessionValue shown={row.place} dash={dash} />
      <span className="text-secondary">
        <SessionValue shown={row.serving} dash={dash} />
      </span>
      <span className="flex flex-wrap gap-x-3 text-secondary">
        {(["rsrp", "rsrq", "sinr"] as const).map((key) => (
          <span key={key}>
            {words.places.columns[key]}{" "}
            <SessionValue shown={row[key]} dash={dash} />
          </span>
        ))}
      </span>
    </Card>
  );
}
// One place on a phone (K14 §10): the point and time, the place, the serving cell and the three readings.
