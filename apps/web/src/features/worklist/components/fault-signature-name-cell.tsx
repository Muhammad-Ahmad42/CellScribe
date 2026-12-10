import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Icon } from "@/components/ui/icon";
import { chevronDownGlyph } from "@/components/ui/icons";
import { TableCell } from "@/components/ui/table-cell";

import { disclosureOf, familyOf, titleOf } from "../lib/fault-signature-text";
import type { SignatureRule } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";

const SEPARATOR = " · ";

type FaultSignatureNameCellProps = {
  rule: SignatureRule;
  words: FaultSignatureWords;
  open: boolean;
  panelId: string;
  onToggle: () => void;
};

export function FaultSignatureNameCell(props: FaultSignatureNameCellProps) {
  const { rule, words, open, panelId, onToggle } = props;
  const { own } = words;
  return (
    <TableCell className="w-full max-w-0 ps-card-compact-inline">
      <DeferredTooltip content={titleOf(own, rule)}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={disclosureOf(own, rule)}
          onClick={onToggle}
          className="flex w-full min-w-0 items-center gap-2 rounded-sm text-start focus-visible:focus-ring"
        >
          <Icon
            glyph={chevronDownGlyph}
            size="sm"
            className={open ? undefined : "-rotate-90"}
          />
          <span className="truncate">
            <span className="text-text-muted">
              {familyOf(own, rule)}
              {SEPARATOR}
            </span>
            <span className="font-medium">{rule.name}</span>
          </span>
        </button>
      </DeferredTooltip>
    </TableCell>
  );
}
// The Rule cell (D7 §4.3, §12): the disclosure button with its chevron, "Transport · X2 degradation", truncated with a tooltip.
