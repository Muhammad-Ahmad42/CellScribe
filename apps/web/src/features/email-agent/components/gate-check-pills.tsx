import {
  checkGlyph,
  circleXGlyph,
  statusUnknownGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";

type GateCheck = Reply["message"]["gate_checks"][number];

type GateCheckPillsProps = {
  checks: readonly GateCheck[];
  words: ReplyWords["incoming"];
};

function labelOf(check: GateCheck, words: ReplyWords["incoming"]) {
  if (check.passed_by === "release" && check.released_by_name) {
    return fillTemplate(words.releasedBy, { name: check.released_by_name });
  }
  return check.label;
}

export function GateCheckPills({ checks, words }: GateCheckPillsProps) {
  return (
    <div className="flex flex-wrap gap-mark-row border-t border-border pt-3">
      {checks.map((check) =>
        check.state === "passed" ? (
          <Pill key={check.label} tone="neutral" icon={checkGlyph}>
            {labelOf(check, words)}
          </Pill>
        ) : check.state === "failed" ? (
          <Pill key={check.label} tone="critical" icon={circleXGlyph}>
            {check.label}
          </Pill>
        ) : (
          <Pill key={check.label} tone="outline" icon={statusUnknownGlyph}>
            {check.label}
          </Pill>
        ),
      )}
    </div>
  );
}
// The gate's checks on an email (F5 §6): neutral pills with a check, a failed one critical, one not checked outlined with a dashed circle.
