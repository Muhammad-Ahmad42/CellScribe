"use client";

import Link from "next/link";

import { TextLink } from "@/components/ui/text-link";
import { hrefFor } from "@/lib/navigation";

import { holdTypedEmail } from "../lib/typed-email";

const BETWEEN_FIELDS =
  "pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-top-4 pointer-coarse:after:-bottom-field";

type ForgotPasswordLinkProps = { label: string; readEmail: () => string };

export function ForgotPasswordLink({
  label,
  readEmail,
}: ForgotPasswordLinkProps) {
  return (
    <TextLink
      asChild
      tone="plain"
      className={`${BETWEEN_FIELDS} inline-block rounded-sm text-label text-primary-text`}
    >
      <Link
        href={hrefFor("auth.forgotPassword")}
        prefetch={false}
        onClick={() => holdTypedEmail(readEmail())}
      >
        {label}
      </Link>
    </TextLink>
  );
}
// A1's "Forgot password?" (A1 §7): opens A4 carrying the typed email in memory; on touch its area fills the space between the fields.
