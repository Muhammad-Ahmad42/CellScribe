import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph } from "@/components/ui/icons";

type SideLinkProps = { href: string; children: string };

export function OperationsSideLink({ href, children }: SideLinkProps) {
  return (
    <Button asChild kind="tertiary" size="sm" className="self-start">
      <Link href={href}>
        {children}
        <Icon glyph={chevronRightGlyph} />
      </Link>
    </Button>
  );
}
// The tertiary link at the foot of H3's Replies and Reports cards (H3 §4).
