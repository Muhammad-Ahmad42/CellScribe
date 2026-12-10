"use client";

import { Card } from "@/components/ui/card";

import { PersonActions } from "./person-actions";
import { PersonMembershipsCell } from "./person-memberships-cell";
import { PersonState } from "./person-state";
import type { PeopleViewProps } from "./people-table";

export function PersonCards(props: PeopleViewProps) {
  const { words, items, meId, zone, busy, footer, onAction } = props;
  const columns = words.people;
  return (
    <div className="flex flex-col gap-3 tablet:hidden">
      <ul aria-label={columns.list} className="flex flex-col gap-3">
        {items.map((person) => (
          <Card
            asChild
            key={person.id}
            padding="compact"
            className="flex flex-col gap-2"
          >
            <li aria-label={person.display_name}>
              <span className="flex flex-col">
                <span className="font-semibold wrap-anywhere">
                  {person.display_name}
                  {person.id === meId ? (
                    <span className="font-normal text-text-muted">
                      {columns.you}
                    </span>
                  ) : null}
                </span>
                <span className="text-secondary wrap-anywhere text-text-muted">
                  {person.email}
                </span>
              </span>
              <PersonState words={columns} person={person} zone={zone} />
              <PersonMembershipsCell words={columns} person={person} />
              <PersonActions
                words={words}
                person={person}
                busy={busy.includes(person.id)}
                block
                onAction={onAction}
              />
            </li>
          </Card>
        ))}
      </ul>
      {footer ? <Card padding="compact">{footer}</Card> : null}
    </div>
  );
}
// J3's people on a phone (J3 §10): one card each with the name, the email, the pills, the workspaces and a full-width action.
