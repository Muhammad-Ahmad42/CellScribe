"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { IconButton } from "@/components/ui/icon-button";
import { copyGlyph } from "@/components/ui/icons";

import { useCopyAddress } from "../hooks/use-copy-address";
import type {
  MailboxWords,
  SetupToastWords,
} from "../lib/setup-checklist-words";

type MailboxAddressProps = {
  address: string;
  words: MailboxWords;
  toasts: SetupToastWords;
};

export function MailboxAddress({
  address,
  words,
  toasts,
}: MailboxAddressProps) {
  const copy = useCopyAddress(toasts);
  return (
    <div className="flex items-start gap-2">
      <span className="min-w-0 py-stack-tight font-medium wrap-anywhere">
        {address}
      </span>
      <DeferredTooltip content={words.copy} describes={false}>
        <IconButton
          icon={copyGlyph}
          label={words.copy}
          size="sm"
          className="shrink-0"
          onClick={() => void copy(address)}
        />
      </DeferredTooltip>
    </div>
  );
}
// The workspace's mailbox address with its copy button (B5 §4, §7), which wraps anywhere when it is long.
