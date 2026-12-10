import type { HTMLAttributes } from "react";

import { Button } from "@/components/ui/button";
import { lockGlyph } from "@/components/ui/icons";

import { EmptyPage } from "./empty-page";

type NoPermissionProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: string;
  description: string;
  adminLine?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

export function NoPermission({
  title,
  description,
  adminLine,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  ...rest
}: NoPermissionProps) {
  return (
    <EmptyPage
      icon={lockGlyph}
      headingLevel="h1"
      title={title}
      description={description}
      note={adminLine}
      {...rest}
    >
      {actionLabel ? (
        <Button block touch onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
      {secondaryLabel ? (
        <Button kind="tertiary" block touch onClick={onSecondary}>
          {secondaryLabel}
        </Button>
      ) : null}
    </EmptyPage>
  );
}
// The No permission page (A8): a lock in a tinted circle, why the page is closed, who to ask and the 44-high actions left (A8 §10).
