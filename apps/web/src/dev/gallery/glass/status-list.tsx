import type { ComponentProps } from "react";

import { Card } from "@/components/ui/card";
import type { Glyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

type StatusRow = {
  key: string;
  name: string;
  status: string;
  tone: ComponentProps<typeof Pill>["tone"];
  icon: Glyph;
};

type StatusListProps = { rows: readonly StatusRow[] };

export function StatusList({ rows }: StatusListProps) {
  return (
    <Card padding="none">
      {rows.map(({ key, name, status, tone, icon }) => (
        <div
          key={key}
          className="flex h-(--doc-glass-row-height) items-center justify-between border-b border-border px-(--doc-glass-card-pad) last:border-b-0"
        >
          <span className="font-medium">{name}</span>
          <Pill tone={tone} icon={icon}>
            {status}
          </Pill>
        </div>
      ))}
    </Card>
  );
}
// A card of named rows, each with its status pill and icon (P143), drawn under the glass on the Glass board.
