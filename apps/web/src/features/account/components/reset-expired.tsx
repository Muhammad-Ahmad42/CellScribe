import Link from "next/link";

import { AuthCard } from "@/components/layout/auth-card";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";

import type { ResetWords } from "../lib/reset-words";
import { BackToSignIn } from "./back-to-sign-in";

export function ResetExpired({ words }: { words: ResetWords }) {
  return (
    <AuthCard title={words.expired.title} description={words.expired.line}>
      <Button asChild kind="primary" size="lg" touch block>
        <Link href={hrefFor("auth.forgotPassword")} prefetch={false}>
          {words.expired.action}
        </Link>
      </Button>
      <BackToSignIn label={words.back} />
    </AuthCard>
  );
}
// A5's expired state (A5 §8): the title and line, Send a new link to A4, and Back to sign in.
