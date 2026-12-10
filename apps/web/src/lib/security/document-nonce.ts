export type NonceGlobal = { __webpack_nonce__?: string };

export function documentNonce(): string | undefined {
  return (globalThis as NonceGlobal).__webpack_nonce__;
}
// The document's nonce as the browser holds it, for parts that inject style elements at run time; on the server there is none.
