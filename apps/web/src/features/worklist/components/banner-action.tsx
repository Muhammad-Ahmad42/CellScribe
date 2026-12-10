import Link from "next/link";

import { Button } from "@/components/ui/button";

export function Action({ href, label }: { href: string; label: string }) {
  return (
    <Button
      asChild
      kind="tertiary"
      size="sm"
      className="-my-1 ms-1 text-text underline"
    >
      <Link href={href}>{label}</Link>
    </Button>
  );
}
// A banner's own link (D4 §8): a small tertiary button in the banner's text colour, underlined, so it reads on every tint.
