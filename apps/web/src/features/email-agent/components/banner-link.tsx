import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

type BannerLinkProps = { href: string; children: ReactNode };

export function BannerLink({ href, children }: BannerLinkProps) {
  return (
    <Button
      asChild
      kind="tertiary"
      size="sm"
      className="-my-1 ms-1 align-baseline text-text underline"
    >
      <Link href={href}>{children}</Link>
    </Button>
  );
}
// A banner's own link on F5 (F5 §7): a small tertiary button in the banner's text colour, underlined, so it reads at 4.5:1 on every tint.
