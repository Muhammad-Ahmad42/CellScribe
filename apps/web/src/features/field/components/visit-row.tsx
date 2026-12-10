"use client";

import { useId, useState } from "react";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { fillTemplate, formatClock } from "@/lib/format";

import type { VisitRowProps } from "../lib/visits-row-props";
import { VisitAssignMenu } from "./visit-assign-menu";
import { VisitReasonCell } from "./visit-reason-cell";
import { VisitSessionList } from "./visit-session-list";
import { VisitSessionsCell } from "./visit-sessions-cell";
import { VisitSiteCell } from "./visit-site-cell";
import { VisitStatePill } from "./visit-state-pill";
import { VisitTestsCell } from "./visit-tests-cell";

export function VisitRow(props: VisitRowProps) {
  const { visit, workspaceId, zone, words, people } = props;
  const [open, setOpen] = useState(false);
  const listId = useId();
  const time = formatClock(visit.due_at, zone);
  const dueName = fillTemplate(words.row.dueName, { time, zone });
  return (
    <>
      <TableRow data-visit={visit.id}>
        <TableCell className="ps-card-inline tabular-nums">
          <span aria-label={dueName}>{time}</span>
        </TableCell>
        <TableCell header>
          <VisitSiteCell visit={visit} words={words} />
        </TableCell>
        <TableCell className="max-w-running-text">
          <VisitReasonCell {...{ visit, workspaceId, words }} />
        </TableCell>
        <TableCell>
          <VisitTestsCell visit={visit} words={words} />
        </TableCell>
        <TableCell>
          <VisitStatePill
            state={visit.state}
            label={words.states[visit.state]}
          />
        </TableCell>
        <TableCell>
          <VisitSessionsCell
            {...{ visit, words, open }}
            controls={listId}
            onToggle={() => setOpen((held) => !held)}
          />
        </TableCell>
        <TableCell className="pe-3 text-end">
          <VisitAssignMenu
            {...{ visit, people, words }}
            onAssign={(person) => props.onAssign(visit, person)}
          />
        </TableCell>
      </TableRow>
      {open ? (
        <tr>
          <td colSpan={7} className="ps-card-inline pe-3 pb-3">
            <VisitSessionList
              {...{ visit, workspaceId, zone, words }}
              id={listId}
            />
          </td>
        </tr>
      ) : null}
    </>
  );
}
// One visit's row in an engineer's table (K13 §4): due time, site as the row header, reason, tests, state, sessions and its action.
