"use client";

import { Select as RadixSelect } from "radix-ui";
import type { ComponentProps } from "react";

import { documentNonce } from "@/lib/security/document-nonce";

export function SelectViewport(
  props: Omit<ComponentProps<typeof RadixSelect.Viewport>, "nonce">,
) {
  return <RadixSelect.Viewport nonce={documentNonce()} {...props} />;
}
// The Select list's viewport, rendered in the browser when the list opens, so its style element carries the document's nonce.
