"use client";

import { createElement, useState } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { Button } from "@/components/ui/button";
import { createChunk } from "@/lib/chunks";

import type { BrandingWords } from "../lib/branding-words";
import type { BrandingRemoveDialogProps } from "./branding-remove-dialog";

const dialog = createChunk<BrandingRemoveDialogProps>(
  async () => (await import("./branding-remove-dialog")).BrandingRemoveDialog,
);

const BUTTON_ID = "branding-logo-remove";

type BrandingLogoRemoveProps = {
  words: BrandingWords;
  busy: boolean;
  onRemove: () => void;
};

export function BrandingLogoRemove(props: BrandingLogoRemoveProps) {
  const { words, busy, onRemove } = props;
  const [open, setOpen] = useState(false);
  const view = useOpenedPart(dialog, {
    open,
    failed: words.remove.openFailed,
    onFailed: () => setOpen(false),
  });
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => document.getElementById(BUTTON_ID)?.focus());
  };
  return (
    <>
      <Button
        id={BUTTON_ID}
        kind="danger-quiet"
        size="sm"
        loading={busy}
        className="max-tablet:w-full"
        onClick={() => setOpen(true)}
      >
        {words.card.remove}
      </Button>
      {open && view
        ? createElement(view, {
            words: words.remove,
            onConfirm: () => {
              setOpen(false);
              onRemove();
            },
            onClose: close,
          })
        : null}
    </>
  );
}
// J20's "Remove the logo" and O13 (J20 §7): the dialog loads as it opens; cancel returns focus here, confirm sends the DELETE.
