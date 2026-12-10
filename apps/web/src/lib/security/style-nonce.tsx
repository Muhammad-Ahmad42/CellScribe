"use client";

import { useEffect, useState } from "react";

import type { NonceGlobal } from "./document-nonce";

type StyleNonceProps = { nonce?: string };

export function StyleNonce({ nonce }: StyleNonceProps) {
  const [documentNonce] = useState(nonce);
  useEffect(() => {
    if (documentNonce)
      (globalThis as NonceGlobal).__webpack_nonce__ = documentNonce;
  }, [documentNonce]);
  return null;
}
// Hands the document's nonce to parts that inject style elements at run time: Radix's scroll lock and the Select's viewport.
