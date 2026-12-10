"use client";

import { Field } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { checkGlyph, copyGlyph } from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { useSsoCopy } from "../hooks/use-sso-copy";
import type { SsoWords } from "../lib/sso-words";

type SsoRedirectFieldProps = { address: string; words: SsoWords };

export function SsoRedirectField({ address, words }: SsoRedirectFieldProps) {
  const text = words.connection;
  const { copied, status, copy } = useSsoCopy(address, words.toasts);
  return (
    <Field label={text.redirect} help={text.redirectHelp}>
      {(control) => (
        <div className="flex items-start gap-2">
          <output
            {...control}
            translate="no"
            className="min-h-control min-w-0 grow rounded-sm border border-border bg-surface-2 px-3 py-2 font-mono text-code wrap-anywhere"
          >
            {address}
          </output>
          <IconButton
            icon={copied ? checkGlyph : copyGlyph}
            label={text.copy}
            onClick={() => void copy()}
          />
          <VisuallyHidden role="status">{status || null}</VisuallyHidden>
        </div>
      )}
    </Field>
  );
}
// J5's redirect address (J5 §6.1, §7): read only, wrapping anywhere, with a copy button that turns to a check for two seconds.
