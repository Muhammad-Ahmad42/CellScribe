import { Card } from "@/components/ui/card";

import { cardLines } from "../lib/roles-text";
import type { RolesWords } from "../lib/roles-words";
import type { PermissionRow, RoleSummary } from "../schemas/roles-schema";

type PermissionCardProps = {
  words: RolesWords;
  roles: readonly RoleSummary[];
  row: PermissionRow;
};

const LINE = "text-secondary text-text-muted";

export function PermissionCard({ words, roles, row }: PermissionCardProps) {
  const lines = cardLines(words, roles, row);
  return (
    <Card asChild padding="compact" className="flex flex-col gap-1">
      <li aria-label={row.label}>
        <span className="font-semibold text-text">{row.label}</span>
        {lines.yes ? <span className={LINE}>{lines.yes}</span> : null}
        {lines.limited.map((line) => (
          <span key={line} className={LINE}>
            {line}
          </span>
        ))}
        {lines.others ? <span className={LINE}>{words.others}</span> : null}
      </li>
    </Card>
  );
}
// One permission on a phone (J4 §10): its label, "Yes: {roles}", each limited role with its limit, and "Others: not allowed".
