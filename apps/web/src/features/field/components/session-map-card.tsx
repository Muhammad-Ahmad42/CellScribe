"use client";

import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { infoGlyph } from "@/components/ui/icons";
import { SegmentedControl } from "@/components/ui/segmented-control";

import { routeMist } from "../lib/session-text";
import { SessionMapBody, type SessionMapBodyProps } from "./session-map-body";

export type SessionMapCardProps = SessionMapBodyProps & {
  onTable: (table: boolean) => void;
};

export function SessionMapCard(props: SessionMapCardProps) {
  const { session, words, table, onTable, ...body } = props;
  const options = [
    { value: "map", label: words.map.mapTab },
    { value: "table", label: words.map.tableTab },
  ];
  return (
    <Card asChild padding="none" className="flex flex-col overflow-hidden">
      <section aria-labelledby="session-map-title">
        <CardHead
          className="flex-wrap px-card-inline py-card-block"
          title={<span id="session-map-title">{words.map.title}</span>}
        >
          <span className="ms-2 me-auto text-meta text-text-muted tabular-nums">
            {routeMist(session, words)}
          </span>
          <SegmentedControl
            aria-label={words.map.view}
            options={options}
            value={table ? "table" : "map"}
            onChange={(value) => onTable(value === "table")}
          />
        </CardHead>
        {session.nr_reporting === "anchor_only" ? (
          <div className="px-4 pb-3">
            <Banner tone="info" compact icon={infoGlyph}>
              <strong>{words.nsa.lead}</strong> {words.nsa.body}
            </Banner>
          </div>
        ) : null}
        <SessionMapBody {...{ session, words, table, onTable }} {...body} />
      </section>
    </Card>
  );
}
// K14's map card (K14 §4): the head with its Mist and the Map and Table switch, the NSA banner, then its body.
