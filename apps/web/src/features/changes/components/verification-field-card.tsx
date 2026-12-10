"use client";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { displayName } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { dayTime, fill } from "../lib/verification-figures";
import { changeText, valueText } from "../lib/verification-text";
import type { FieldResult, FieldPointResult } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationFieldSessions } from "./verification-field-sessions";
import { VerificationGatedLink } from "./verification-gated-link";

type VerificationFieldCardProps = {
  workspaceId: string;
  changeId: string;
  field: FieldResult | null;
  waiting: boolean;
  zone: string;
  words: VerificationWords;
};

function pointRow(
  point: FieldPointResult,
  index: number,
  words: VerificationWords,
) {
  const { field } = words;
  return (
    <TableRow key={`${point.point}-${point.test}-${index}`}>
      <TableCell className="ps-card-inline">
        {displayName(point.point)}
      </TableCell>
      <TableCell>{field[point.test]}</TableCell>
      <TableCell numeric>
        {valueText(point.before, point.unit, words)}
      </TableCell>
      <TableCell numeric>{valueText(point.after, point.unit, words)}</TableCell>
      <TableCell numeric>
        {changeText(point.difference, point.unit, words)}
      </TableCell>
    </TableRow>
  );
}

export function VerificationFieldCard(props: VerificationFieldCardProps) {
  const { workspaceId, changeId, field, waiting, zone, words } = props;
  const text = words.field;
  const sessions = field
    ? fill(text.sessions, {
        before: fill(text.session, {
          day: dayTime(field.before_session.at, zone).day,
          name: displayName(field.before_session.by.name),
        }),
        after: fill(text.session, {
          day: dayTime(field.after_session.at, zone).day,
          name: displayName(field.after_session.by.name),
        }),
      })
    : null;
  const head = [text.point, text.test, text.before, text.after, text.change];
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={text.title}>
        <CardHead title={text.title} />
        {field && sessions ? (
          <>
            <VerificationFieldSessions
              {...{ workspaceId, field, sessions, words }}
            />
            <Table
              framed={false}
              density="compact"
              caption={text.caption}
              head={head.map((name, index) => (
                <TableHeadCell key={name} numeric={index > 1}>
                  {name}
                </TableHeadCell>
              ))}
            >
              {field.points.map((point, index) =>
                pointRow(point, index, words),
              )}
            </Table>
          </>
        ) : (
          <div className="flex flex-col items-start gap-2">
            <p className="text-secondary text-text-muted">
              {waiting ? text.noneYet : text.none}
            </p>
            <VerificationGatedLink
              kind="tertiary"
              size="sm"
              className="-ms-3"
              workspaceId={workspaceId}
              capability="visits.read"
              href={hrefFor(
                "field.visits",
                { workspaceId },
                { change: changeId },
              )}
              words={words}
            >
              {text.plan}
            </VerificationGatedLink>
          </div>
        )}
      </section>
    </Card>
  );
}
// D10's Field results (D10 §4, §8): the two sessions and the same points before and after, or none yet with Plan a field visit.
