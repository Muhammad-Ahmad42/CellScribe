"use client";

import { useSearchParams } from "next/navigation";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { AuthCard } from "@/components/layout/auth-card";
import { Banner } from "@/components/ui/banner";
import { circleAlertGlyph } from "@/components/ui/icons";

import { useHeadingFocus } from "../hooks/use-heading-focus";
import { useVerify } from "../hooks/use-verify";
import type { VerifyWords } from "../lib/verify-words";
import { AddressLine } from "./address-line";
import { AuthSkeleton } from "./auth-skeleton";
import { VerifyError } from "./verify-error";
import { VerifyResultCard } from "./verify-result-card";
import { VerifyWaitingBody } from "./verify-waiting-body";

type VerifyCardProps = {
  token: string | null;
  words: VerifyWords;
  access: Pick<PartErrorWords, "reference">;
};

export function VerifyCard({ token, words, access }: VerifyCardProps) {
  const live = useSearchParams().get("token");
  const c = useVerify(live || token);
  const { view } = c;
  const ref = useHeadingFocus(view.kind, view.kind !== "loading");
  return (
    <div ref={ref} className="contents">
      {view.kind === "loading" || view.kind === "nothing" ? (
        <AuthSkeleton label={words.checking} fields={0} />
      ) : view.kind === "error" ? (
        <VerifyError
          error={view.error}
          words={words}
          access={access}
          onRetry={c.retry}
        />
      ) : view.kind === "waiting" ? (
        <AuthCard
          title={words.title}
          description={
            <AddressLine template={words.line} address={view.email} />
          }
          banner={
            c.resend === "failed" ? (
              <Banner tone="critical" icon={circleAlertGlyph} role="alert">
                {words.resendFailed}
              </Banner>
            ) : null
          }
        >
          <VerifyWaitingBody
            email={view.email}
            readyAt={view.readyAt}
            since={view.since}
            resent={view.resent}
            status={c.resend}
            words={words}
            onResend={() => void c.resendLink()}
          />
        </AuthCard>
      ) : (
        <VerifyResultCard
          words={words}
          confirmed={view.kind === "confirmed" ? view : null}
          onContinue={() =>
            view.kind === "confirmed" && c.proceed(view.waiting, view.returnTo)
          }
        />
      )}
    </div>
  );
}
// A3's card (A3 §4, §8): the loading form, the link-check error, the waiting state with its resend, or a confirmed or unusable link.
