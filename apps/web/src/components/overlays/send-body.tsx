import type { OutgoingView, SendText } from "@/lib/approvals";

import { SendCheck } from "./send-check";
import { SendMessage } from "./send-message";
import { SendReadFailed } from "./send-read-failed";
import { SendRecipients } from "./send-recipients";
import { SendSkeleton } from "./send-skeleton";

type SendBodyProps = {
  outgoing: OutgoingView;
  words: SendText;
  reasonId: string;
};

export function SendBody({ outgoing, words, reasonId }: SendBodyProps) {
  const { message, error } = outgoing;
  if (error) {
    return (
      <SendReadFailed error={error} words={words} onRetry={outgoing.retry} />
    );
  }
  if (!message) return <SendSkeleton />;
  return (
    <>
      <SendRecipients
        to={message.to}
        cc={message.cc}
        subject={message.subject}
        words={words}
      />
      <SendMessage message={message} words={words} />
      <SendCheck {...message.number_check} words={words} reasonId={reasonId} />
    </>
  );
}
// What O6 shows between its banners and its actions: the loading form, the read's error, or recipients, message and number check.
