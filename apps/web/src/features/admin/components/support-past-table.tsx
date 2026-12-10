"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate } from "@/lib/format";

import { type Clock, dayTimeText } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import {
  auditHref,
  endedText,
  granteeName,
  lastMoment,
} from "../lib/support-grants-text";
import type { SupportGrant } from "../schemas/support-grants-schema";
import { ServiceHealthLink } from "./service-health-link";

type SupportPastTableProps = {
  workspaceId: string;
  grants: SupportGrant[];
  clock: Clock;
  meId: string | null;
  words: ServiceHealthWords;
};

export function SupportPastTable(props: SupportPastTableProps) {
  const { workspaceId, grants, clock, meId, words } = props;
  const { past } = words;
  const head = [past.person, past.reason, past.from, past.until, past.ended]
    .map((label) => <TableHeadCell key={label}>{label}</TableHeadCell>)
    .concat(<TableHeadCell key="audit" />);
  return (
    <Table
      density="compact"
      minWidth="card-table"
      caption={past.title}
      head={head}
      className="max-tablet:hidden"
    >
      {grants.map((grant) => {
        const name = granteeName(grant);
        return (
          <TableRow key={grant.id}>
            <TableCell header>{name}</TableCell>
            <TableCell className="max-w-approval-text min-w-kpi-name-min whitespace-normal">
              <Tooltip content={grant.reason} describes>
                <span
                  tabIndex={0}
                  className="line-clamp-2 focus-visible:focus-ring"
                >
                  {grant.reason}
                </span>
              </Tooltip>
            </TableCell>
            <TableCell numeric className="whitespace-normal">
              {dayTimeText(grant.starts_at, clock, past.moment)}
            </TableCell>
            <TableCell numeric className="whitespace-normal">
              {dayTimeText(lastMoment(grant), clock, past.moment)}
            </TableCell>
            <TableCell className="whitespace-normal">
              {endedText(grant, words, meId)}
            </TableCell>
            <TableCell>
              <ServiceHealthLink
                href={auditHref(workspaceId, grant, clock)}
                capability="audit.read"
                name={fillTemplate(past.auditName, { name })}
                className="-ms-3"
              >
                {past.audit}
              </ServiceHealthLink>
            </TableCell>
          </TableRow>
        );
      })}
    </Table>
  );
}
// J21's Past access table (J21 §4.2), compact in its scrolling frame: person, reason, from, until, how it ended, and the audit log.
