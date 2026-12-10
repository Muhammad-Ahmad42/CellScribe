"use client";

import { AnimatePresence } from "motion/react";

import { BulkBar } from "@/components/overlays/bulk-bar";
import { inverseActionStyles } from "@/components/overlays/inverse-action";
import { ActionButton } from "@/components/ui/action-button";

import type { BulkIntent } from "../lib/bulk-plan";
import { triageReason } from "../lib/triage-reason";
import type {
  PersonRef,
  TriageAction,
  WorklistRow,
} from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { pluralOf } from "../lib/worklist-row-text";
import { WorklistAssignMenu } from "./worklist-assign-menu";
import { WorklistDismissMenu } from "./worklist-dismiss-menu";

type WorklistBulkBarProps = {
  rows: readonly WorklistRow[];
  people: readonly PersonRef[];
  me: string | null;
  words: WorklistPageWords;
  onAct: (intent: BulkIntent) => void;
  onClear: () => void;
  onMenu: (open: boolean) => void;
};

export function WorklistBulkBar(props: WorklistBulkBarProps) {
  const { rows, words, onAct } = props;
  const { own } = words;
  const action = inverseActionStyles();
  const can = (name: TriageAction) =>
    rows.some((row) => row.triage.allowed_actions.includes(name));
  const reason = (name: TriageAction) =>
    rows.map((row) => triageReason(row.triage, name, own.menu)).find(Boolean);
  const watched = rows.every((row) => row.triage.state === "watching");
  const watch = watched ? "unwatch" : "watch";
  const button = (name: TriageAction, label: string, onClick?: () => void) => (
    <ActionButton
      kind="tertiary"
      size="sm"
      className={action}
      allowed={can(name)}
      reason={reason(name)}
      onClick={onClick}
    >
      {label}
    </ActionButton>
  );
  const assign = button("assign", own.menu.assign);
  return (
    <AnimatePresence>
      {rows.length ? (
        <BulkBar
          key="bulk"
          label={own.bulkLabel}
          count={pluralOf(own.selected, rows.length)}
          clearLabel={own.clearSelection}
          onClear={props.onClear}
          className="sticky bottom-4 z-(--z-sticky) mx-auto w-fit max-tablet:bottom-bottombar max-tablet:w-full max-tablet:gap-0 max-tablet:overflow-x-auto"
        >
          {can("assign") ? (
            <WorklistAssignMenu
              trigger={assign}
              people={props.people}
              me={props.me}
              current={null}
              words={own.menu}
              onOpenChange={props.onMenu}
              onPick={(person) =>
                onAct(
                  person ? { kind: "assign", person } : { kind: "unassign" },
                )
              }
            />
          ) : (
            assign
          )}
          {button(watch, watched ? own.menu.stopWatching : own.menu.watch, () =>
            onAct({ kind: watch }),
          )}
          {can("dismiss") ? (
            <WorklistDismissMenu
              trigger={button("dismiss", own.menu.dismiss)}
              words={own.menu}
              onPick={(reason) => onAct({ kind: "dismiss", reason })}
            />
          ) : null}
        </BulkBar>
      ) : null}
    </AnimatePresence>
  );
}
// D2's bulk bar (D2 §4, §7): the count, Assign with the team's menu, Watch or Stop watching, Dismiss with its reasons, and Clear.
