"use client";

import { fillWords } from "@/components/feedback/access-words";
import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { useResendTimer } from "../hooks/use-resend-timer";
import { minutesAndSeconds } from "../lib/verify-timing";
import type { VerifyWords } from "../lib/verify-words";
import type { ResendStatus } from "../store/verify-store";
import { BackToSignIn } from "./back-to-sign-in";

type VerifyWaitingBodyProps = {
  email: string;
  readyAt: number;
  since: number;
  resent: boolean;
  status: ResendStatus;
  words: VerifyWords;
  onResend(): void;
};

export function VerifyWaitingBody(props: VerifyWaitingBodyProps) {
  const { email, readyAt, resent, status, words, onResend } = props;
  const { left, ready, announce } = useResendTimer(readyAt, props.since);
  const sending = status === "sending";
  const label = ready
    ? words.resend
    : fillWords(words.resendIn, { time: minutesAndSeconds(left) });
  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-secondary text-text-muted">{words.note}</p>
      <p
        role="status"
        className="text-center text-secondary text-text empty:hidden"
      >
        {resent ? fillWords(words.sent, { email }) : null}
      </p>
      <Button
        kind="secondary"
        touch
        block
        loading={sending}
        aria-disabled={!ready || undefined}
        onClick={ready && !sending ? onResend : undefined}
      >
        {label}
      </Button>
      <BackToSignIn label={words.back} />
      <VisuallyHidden role="status">
        {announce ? words.canResend : sending ? words.sending : null}
      </VisuallyHidden>
    </div>
  );
}
// A3's waiting body (A3 §4, §12): the note, the resend button counting down with aria-disabled, and Back to sign in.
