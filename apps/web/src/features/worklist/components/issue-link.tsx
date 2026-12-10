import Link from "next/link";
import type { ReactNode } from "react";

import { TOUCH_AREA } from "@/components/ui/touch-target";
import { hrefFor } from "@/lib/navigation";
import { mergeClasses } from "@/lib/styling/variants";

type IssueLinkProps = {
  workspaceId: string;
  issueId: string;
  className?: string;
  children: ReactNode;
};

export function IssueLink({
  workspaceId,
  issueId,
  className,
  children,
}: IssueLinkProps) {
  return (
    <Link
      href={hrefFor("worklist.issue", { workspaceId, issueId })}
      className={mergeClasses(
        TOUCH_AREA,
        "rounded-sm font-medium text-primary-text underline focus-visible:focus-ring",
        className,
      )}
    >
      {children}
    </Link>
  );
}
// A cell name that opens its issue (D4) from D1 and E6, every row linked (P58).
