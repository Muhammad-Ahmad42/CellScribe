import Link from "next/link";

import { Button } from "@/components/ui/button";

import { signInHref } from "../lib/sign-in-href";

type SignInLinkButtonProps = {
  label: string;
  returnTo?: string;
  kind?: "primary" | "secondary";
};

export function SignInLinkButton({
  label,
  returnTo,
  kind = "primary",
}: SignInLinkButtonProps) {
  return (
    <Button
      asChild
      kind={kind}
      size={kind === "primary" ? "lg" : "md"}
      touch
      block
    >
      <Link href={signInHref(returnTo)} prefetch={false}>
        {label}
      </Link>
    </Button>
  );
}
// A block button that opens A1 (A3, A4, A5, A7): primary or secondary, with a returnTo when one is kept.
