"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { pluralTemplate } from "@/lib/format";

import type { NewReportWords } from "../lib/new-report-words";
import type { Group } from "../schemas/choices-schema";

const KINDS = ["region", "cluster", "vendor", "custom"] as const;

type GroupChecksProps = {
  groups: readonly Group[];
  chosen: readonly string[];
  busy: boolean;
  invalid: boolean;
  words: NewReportWords["covers"];
  onToggle: (id: string) => void;
};

export function GroupChecks(props: GroupChecksProps) {
  const { groups, chosen, busy, invalid, words } = props;
  return (
    <div data-field="groupIds" className="flex flex-col gap-2 ps-6">
      {KINDS.map((kind) => {
        const own = groups.filter((group) => group.kind === kind);
        if (own.length === 0) return null;
        return (
          <div
            key={kind}
            role="group"
            aria-label={words[kind]}
            className="flex flex-col"
          >
            <span aria-hidden="true" className="text-label text-text-muted">
              {words[kind]}
            </span>
            {own.map((group) => (
              <Checkbox
                key={group.id}
                label={pluralTemplate(words.groupCount, group.cell_count, {
                  name: group.name,
                })}
                checked={chosen.includes(group.id)}
                aria-invalid={invalid ? true : undefined}
                onChange={() => !busy && props.onToggle(group.id)}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
// O10's groups as checkboxes under their kind's label (O10 §4), as J12 draws them.
