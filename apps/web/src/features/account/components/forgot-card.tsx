"use client";

import { AuthCard } from "@/components/layout/auth-card";
import { Banner } from "@/components/ui/banner";
import { circleAlertGlyph } from "@/components/ui/icons";

import { useForgot } from "../hooks/use-forgot";
import { useHeadingFocus } from "../hooks/use-heading-focus";
import type { ForgotWords } from "../lib/forgot-words";
import { AddressLine } from "./address-line";
import { ForgotForm } from "./forgot-form";
import { SignInLinkButton } from "./sign-in-link-button";

export function ForgotCard({ words }: { words: ForgotWords }) {
  const c = useForgot();
  const sent = c.status === "sent" && c.sentTo;
  const ref = useHeadingFocus(sent ? "sent" : "form", Boolean(sent));
  return (
    <div ref={ref} className="contents">
      {sent ? (
        <AuthCard
          title={words.sent.title}
          description={
            <AddressLine template={words.sent.line} address={sent} />
          }
        >
          <p className="text-center text-secondary text-text-muted">
            {words.sent.note}
          </p>
          <SignInLinkButton kind="secondary" label={words.back} />
        </AuthCard>
      ) : (
        <AuthCard
          title={words.title}
          description={words.line}
          banner={
            c.status === "unavailable" ? (
              <Banner tone="critical" icon={circleAlertGlyph} role="alert">
                {words.failed}
              </Banner>
            ) : null
          }
        >
          <ForgotForm
            words={words}
            email={c.email}
            problem={c.problem}
            busy={c.status === "sending"}
            onSubmit={(event) => void c.submit(event)}
          />
        </AuthCard>
      )}
    </div>
  );
}
// A4's card (A4 §4, §8): the reset request form with its unavailable banner, or the sent state for the address typed.
