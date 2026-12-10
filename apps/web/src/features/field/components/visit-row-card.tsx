"use client";

import { useId, useState } from "react";

import { Card } from "@/components/ui/card";
import { fillTemplate, formatClock } from "@/lib/format";

import { dotted, testsLine } from "../lib/visits-view";
import type { VisitRowProps } from "../lib/visits-row-props";
import { VisitAssignMenu } from "./visit-assign-menu";
import { VisitReasonCell } from "./visit-reason-cell";
import { VisitSessionList } from "./visit-session-list";
import { VisitSessionsCell } from "./visit-sessions-cell";
import { VisitStatePill } from "./visit-state-pill";

export function VisitRowCard(props: VisitRowProps) {
  const { visit, workspaceId, zone, words, people } = props;
  const [open, setOpen] = useState(false);
  const listId = useId();
  const time = formatClock(visit.due_at, zone);
  const tests = testsLine(visit, words);
  const site = fillTemplate(words.row.site, { code: visit.site.code });
  return (
    <Card tone="flat" nested padding="side" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold tabular-nums">{dotted(time, site)}</span>
        <VisitStatePill state={visit.state} label={words.states[visit.state]} />
      </div>
      <VisitReasonCell {...{ visit, workspaceId, words }} />
      <span className="text-meta text-text-muted">
        {dotted(tests.plan, tests.detail)}
      </span>
      <VisitSessionsCell
        {...{ visit, words, open }}
        controls={listId}
        onToggle={() => setOpen((held) => !held)}
      />
      {open ? (
        <VisitSessionList
          {...{ visit, workspaceId, zone, words }}
          id={listId}
        />
      ) : null}
      <VisitAssignMenu
        {...{ visit, people, words }}
        block
        onAssign={(person) => props.onAssign(visit, person)}
      />
    </Card>
  );
}
// One visit as a card on a phone (K13 §10): "{due} · Site {code}" with its state, the reason, the tests, the sessions line and "Assign".
