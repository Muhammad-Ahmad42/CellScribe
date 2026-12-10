"use client";

import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { UsersPageWords } from "../lib/users-words";
import type { OrganisationUser } from "../schemas/users-schema";
import { type PersonActionHandler, PersonActions } from "./person-actions";
import { PersonMembershipsCell } from "./person-memberships-cell";
import { PersonName } from "./person-name";
import { PersonState } from "./person-state";

export type PeopleViewProps = {
  words: UsersPageWords;
  items: readonly OrganisationUser[];
  meId: string | null;
  zone: string;
  busy: readonly string[];
  footer: ReactNode;
  onAction: PersonActionHandler;
};

const FIRST = "ps-card-compact-inline";
const LAST = "pe-card-compact-inline";

export function PeopleTable(props: PeopleViewProps & { caption: string }) {
  const { words, items, meId, zone, busy, footer, onAction } = props;
  const columns = words.people;
  const head = (
    <>
      <TableHeadCell className={`w-1/3 ${FIRST}`}>
        {columns.person}
      </TableHeadCell>
      <TableHeadCell>{columns.memberships}</TableHeadCell>
      <TableHeadCell className="w-1/4">{columns.state}</TableHeadCell>
      <TableHeadCell className={`w-3/20 ${LAST}`}>
        <VisuallyHidden>{columns.actions}</VisuallyHidden>
      </TableHeadCell>
    </>
  );
  return (
    <Card
      padding="none"
      className="flex min-w-0 flex-col overflow-hidden max-tablet:hidden"
    >
      <Table
        head={head}
        caption={props.caption}
        framed={false}
        fixed
        stickyHead
        scroll
        minWidth="card-table"
      >
        {items.map((person) => (
          <TableRow key={person.id}>
            <TableCell className={`overflow-hidden align-top ${FIRST}`}>
              <PersonName
                name={person.display_name}
                email={person.email}
                you={person.id === meId ? columns.you : null}
              />
            </TableCell>
            <TableCell className="align-top whitespace-normal">
              <PersonMembershipsCell words={columns} person={person} />
            </TableCell>
            <TableCell className="align-top whitespace-normal">
              <PersonState words={columns} person={person} zone={zone} />
            </TableCell>
            <TableCell className={`text-end align-top ${LAST}`}>
              <PersonActions
                words={words}
                person={person}
                busy={busy.includes(person.id)}
                onAction={onAction}
              />
            </TableCell>
          </TableRow>
        ))}
      </Table>
      {footer ? (
        <div className="border-t border-border px-card-compact-inline py-2">
          {footer}
        </div>
      ) : null}
    </Card>
  );
}
// J3's People table (J3 §4) in a card: person, workspaces and roles, state and the row's action, a footer row for "Show more".
