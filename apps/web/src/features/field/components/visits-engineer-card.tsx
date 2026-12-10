"use client";

import { useId } from "react";

import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { VisitRowProps } from "../lib/visits-row-props";
import { initialsOf, type VisitCardView } from "../lib/visits-view";
import { VisitRow } from "./visit-row";
import { VisitRowCard } from "./visit-row-card";
import { VisitsMore } from "./visits-more";

export type VisitsEngineerCardProps = Omit<VisitRowProps, "visit"> & {
  card: VisitCardView;
  dayText: string;
  more: {
    shown: boolean;
    loading: boolean;
    failed: boolean;
    onMore: () => void;
  };
};

export function VisitsEngineerCard(props: VisitsEngineerCardProps) {
  const { card, dayText, words, more, ...row } = props;
  const titleId = useId();
  const name = card.person?.name ?? words.card.notAssigned;
  const caption = fillTemplate(
    card.person ? words.card.caption : words.card.captionNone,
    { name, day: dayText },
  );
  const { columns } = words;
  const head = (
    <>
      <TableHeadCell className="ps-card-inline">{columns.due}</TableHeadCell>
      <TableHeadCell>{columns.site}</TableHeadCell>
      <TableHeadCell>{columns.reason}</TableHeadCell>
      <TableHeadCell>{columns.tests}</TableHeadCell>
      <TableHeadCell>{columns.state}</TableHeadCell>
      <TableHeadCell>{columns.sessions}</TableHeadCell>
      <TableHeadCell>
        <VisuallyHidden>{columns.actions}</VisuallyHidden>
      </TableHeadCell>
    </>
  );
  return (
    <Card asChild padding="none" className="overflow-hidden">
      <section aria-labelledby={titleId}>
        <div className="flex items-center gap-3 px-card-inline py-3">
          <Avatar
            tone="neutral"
            initials={initialsOf(name)}
            aria-hidden="true"
          />
          <h2 id={titleId} className="text-card-heading">
            {name}
          </h2>
          <span className="text-meta text-text-muted">
            {pluralTemplate(words.card.count, card.rows.length)}
          </span>
        </div>
        <Table
          framed={false}
          caption={<VisuallyHidden>{caption}</VisuallyHidden>}
          minWidth="issues-table"
          head={head}
          className="max-tablet:hidden"
        >
          {card.rows.map((visit) => (
            <VisitRow key={visit.id} visit={visit} {...row} words={words} />
          ))}
        </Table>
        <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
          {card.rows.map((visit) => (
            <li key={visit.id} data-visit={visit.id}>
              <VisitRowCard visit={visit} {...row} words={words} />
            </li>
          ))}
        </ul>
        {more.shown ? <VisitsMore words={words} {...more} /> : null}
      </section>
    </Card>
  );
}
// One engineer's card (K13 §4): their name and count, a table of their visits (cards on a phone), and "Show more" when pages remain.
