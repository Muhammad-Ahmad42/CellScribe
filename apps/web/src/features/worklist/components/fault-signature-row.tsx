import type { MouseEvent } from "react";

import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { SignatureRule } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { FaultSignatureCountsCells } from "./fault-signature-counts-cells";
import { FaultSignatureDetail } from "./fault-signature-detail";
import { FaultSignatureKpisCell } from "./fault-signature-kpis-cell";
import { FaultSignatureNameCell } from "./fault-signature-name-cell";
import { FaultSignatureOpenIssues } from "./fault-signature-open-issues";
import { FaultSignatureTodayCell } from "./fault-signature-today-cell";

export type FaultSignatureRowProps = {
  workspaceId: string;
  rule: SignatureRule;
  words: FaultSignatureWords;
  open: boolean;
  wantIssues: boolean;
  onToggle: () => void;
  onOpenIssues: () => void;
  onIssuesFocused: () => void;
};

const onPlain = (act: () => void) => (event: MouseEvent) => {
  if (!(event.target as Element).closest("a, button, [tabindex]")) act();
};

export function FaultSignatureRow(props: FaultSignatureRowProps) {
  const { workspaceId, rule, words, open, wantIssues } = props;
  const panelId = `signature-${rule.id}`;
  return (
    <>
      <TableRow onClick={onPlain(props.onToggle)}>
        <FaultSignatureNameCell
          rule={rule}
          words={words}
          open={open}
          panelId={panelId}
          onToggle={props.onToggle}
        />
        <FaultSignatureKpisCell rule={rule} />
        <FaultSignatureTodayCell rule={rule} words={words} />
        <FaultSignatureCountsCells rule={rule} words={words} />
        <TableCell className="pe-card-compact-inline text-end">
          <FaultSignatureOpenIssues
            workspaceId={workspaceId}
            words={words}
            onOpen={props.onOpenIssues}
          />
        </TableCell>
      </TableRow>
      {open ? (
        <tr>
          <td colSpan={6} className="border-b border-border p-0">
            <FaultSignatureDetail
              id={panelId}
              workspaceId={workspaceId}
              rule={rule}
              words={words}
              wantIssues={wantIssues}
              onOpenIssues={props.onOpenIssues}
              onIssuesFocused={props.onIssuesFocused}
            />
          </td>
        </tr>
      ) : null}
    </>
  );
}
// One rule's row and, when open, its detail row in place (D7 §4.4): a press on the row or its button opens it.
