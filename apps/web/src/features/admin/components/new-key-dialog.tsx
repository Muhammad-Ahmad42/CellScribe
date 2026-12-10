"use client";

import { useRef, useState } from "react";

import { Dialog } from "@/components/overlays/dialog";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { checkGlyph, copyGlyph, infoGlyph } from "@/components/ui/icons";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";

import type { IntegrationsWords } from "../lib/integrations-words";

export type NewKeyDialogProps = {
  name: string;
  secret: string;
  words: IntegrationsWords["fresh"];
  onClose: () => void;
};

type Copy = "idle" | "copied" | "failed";

export function NewKeyDialog(props: NewKeyDialogProps) {
  const { secret, words, onClose } = props;
  const field = useRef<HTMLInputElement>(null);
  const [copy, setCopy] = useState<Copy>("idle");
  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopy("copied");
    } catch {
      setCopy("failed");
      field.current?.select();
    }
  };
  const said = { idle: "", copied: words.copied, failed: words.copyFailed };
  return (
    <Dialog
      open
      size="form"
      keepOnOutside
      title={words.title}
      description={words.line}
      closeLabel={words.close}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        field.current?.focus();
        field.current?.select();
      }}
      actions={
        <Button kind="primary" onClick={onClose}>
          {words.done}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <p role="status" className="sr-only">
          {words.announce}
        </p>
        <Banner tone="success" icon={infoGlyph} compact>
          {words.leave}
        </Banner>
        <Field label={words.label}>
          {(control) => (
            <div className="flex items-center gap-2">
              <Input
                {...control}
                ref={field}
                readOnly
                value={secret}
                spellCheck={false}
                autoComplete="off"
                className="font-mono"
              />
              <IconButton
                outline
                icon={copy === "copied" ? checkGlyph : copyGlyph}
                label={words.copy}
                onClick={() => void copyKey()}
              />
            </div>
          )}
        </Field>
        <p role="status" className="sr-only">
          {said[copy]}
        </p>
      </div>
    </Dialog>
  );
}
// The new key, shown once (J15 §7, §8): the value read-only and selected, a copy button, the note that it won't be shown again.
