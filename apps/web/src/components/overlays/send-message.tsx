import { SafeEmailBody } from "@/components/ui/safe-email-body";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import type { OutgoingMessage, SendText } from "@/lib/approvals";

import { SendAttachments } from "./send-attachments";

type SendMessageProps = {
  message: OutgoingMessage;
  words: SendText;
};

export function SendMessage({ message, words }: SendMessageProps) {
  return (
    <article className="flex flex-col gap-card-tight rounded-control-lg border border-border bg-surface-1 px-4 py-3 text-secondary">
      <VisuallyHidden>
        <h3>{words.message}</h3>
      </VisuallyHidden>
      <SafeEmailBody
        body={{ format: "html", content: message.body.html }}
        title={words.body}
        failedLine={words.bodyFailed}
        tabbable={false}
      />
      <SendAttachments files={message.attachments} words={words} />
    </article>
  );
}
// O6's message block (O6 §4): the body as it will arrive, through the safe email frame, and its attachments.
