import { type ReactNode, useId } from "react";

import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import type { Glyph } from "@/components/ui/icons";

type DataSourcesCardProps = {
  icon: Glyph;
  label: string;
  title: string;
  line: string;
  state: ReactNode;
  actions: ReactNode;
  children: ReactNode;
};

export function DataSourcesCard(props: DataSourcesCardProps) {
  const { icon, label, title, line, state, actions, children } = props;
  const titleId = useId();
  return (
    <li>
      <Card asChild padding="compact" className="flex flex-col gap-4">
        <article aria-labelledby={titleId}>
          <div className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row">
            <IconTile icon={icon} />
            <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
              <span className="text-label tracking-label text-text-muted">
                {label}
              </span>
              <h2 id={titleId} className="font-semibold wrap-anywhere">
                {title}
              </h2>
              <span className="text-secondary text-text-muted">{line}</span>
            </div>
            {state}
            <div className="ms-auto flex flex-wrap gap-2 max-tablet:ms-0 max-tablet:basis-full max-tablet:flex-col">
              {actions}
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-border pt-3">
            {children}
          </div>
        </article>
      </Card>
    </li>
  );
}
// One source as E7's item card (J7 §4): the tile, label, title and line, the state block and actions, then its rows below a hairline.
