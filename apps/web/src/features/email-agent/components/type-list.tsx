import { Card } from "@/components/ui/card";

import type { TypeView } from "../lib/overview-view";
import { TypeLink } from "./type-link";

export function TypeList({ rows }: { rows: readonly TypeView[] }) {
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li key={row.type}>
          <Card
            tone="flat"
            nested
            className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
          >
            <span className="flex items-center justify-between gap-2">
              <TypeLink row={row} className="font-semibold" />
              <span className="tabular-nums">{row.count}</span>
            </span>
            <span className="text-secondary text-text-muted">{row.rule}</span>
          </Card>
        </li>
      ))}
    </ul>
  );
}
// F1's types on phones (F1 §10, the Tables board): one card per type, its word with its count at the end, then the rule in Mist.
