import { Card } from "@/components/ui/card";

import type { TypeRow } from "../lib/operations-emails";
import { OperationsTypeLink } from "./operations-type-link";

export function OperationsEmailsList({ rows }: { rows: readonly TypeRow[] }) {
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li key={row.type}>
          <Card
            tone="flat"
            nested
            className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
          >
            <OperationsTypeLink row={row} className="font-semibold" />
            <span className="text-secondary text-text-muted tabular-nums">
              {row.line}
            </span>
          </Card>
        </li>
      ))}
    </ul>
  );
}
// H3's types on phones (H3 §10, the Tables board): one card a type, its word, then "{n} emails · {a} on their own · {b} approved".
