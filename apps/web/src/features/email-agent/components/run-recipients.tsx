import { globeGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { displayName } from "@/lib/format";

import type { AgentRun } from "../schemas/agent-run-schema";

type RunRecipientsProps = {
  list: AgentRun["delivery"]["to"];
  dash: string;
  outside: string;
  externalShown: boolean;
};

export function RunRecipients({
  list,
  dash,
  outside,
  externalShown,
}: RunRecipientsProps) {
  if (!list.length) return dash;
  return (
    <span className="flex flex-col gap-1">
      {list.map(({ label, external }) => (
        <span
          key={label}
          className="flex flex-wrap items-center gap-inline-mark"
        >
          <span className="wrap-anywhere">{displayName(label)}</span>
          {external && externalShown ? (
            <Pill size="sm" tone="warning" icon={globeGlyph}>
              {outside}
            </Pill>
          ) : null}
        </span>
      ))}
    </span>
  );
}
// A To or Cc line of the delivery (F3 §4.1): each address or list, with the warning pill for one outside the company in V1.
