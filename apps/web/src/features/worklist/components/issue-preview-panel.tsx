import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

type IssuePreviewPanelProps = {
  label: string;
  title: string;
  line?: string;
  announce: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
};

export function IssuePreviewPanel(props: IssuePreviewPanelProps) {
  const { label, title, line, announce, closeLabel, onClose } = props;
  return (
    <Card
      asChild
      className="flex w-menu-wide shrink-0 flex-col gap-card-loose self-start px-drawer-pad pt-drawer-pad pb-4"
    >
      <aside aria-label={label}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-stack-text">
            <h2 className="text-card-heading">{title}</h2>
            {line ? <p className="text-meta text-text-muted">{line}</p> : null}
          </div>
          <IconButton
            size="sm"
            icon={xGlyph}
            label={closeLabel}
            className="-me-2 -mt-1"
            onClick={onClose}
          />
        </div>
        {props.children}
        <VisuallyHidden role="status">{announce}</VisuallyHidden>
      </aside>
    </Card>
  );
}
// O16 beside the table (O16 §4, §12): a non-modal aside on the panel surface, its head and close button, announcing the issue.
