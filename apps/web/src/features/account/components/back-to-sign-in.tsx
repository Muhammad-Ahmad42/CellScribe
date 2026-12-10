import Link from "next/link";

import { TextLink } from "@/components/ui/text-link";
import { TOUCH_AREA } from "@/components/ui/touch-target";

import { signInHref } from "../lib/sign-in-href";

export function BackToSignIn({ label }: { label: string }) {
  return (
    <div className="text-center">
      <TextLink
        asChild
        tone="plain"
        className={`${TOUCH_AREA} inline-block rounded-sm text-label text-primary-text`}
      >
        <Link href={signInHref()} prefetch={false}>
          {label}
        </Link>
      </TextLink>
    </div>
  );
}
// The centred "Back to sign in" link of A3 to A5 (A4 §4): label text in primary-text with A1's plain underline.
