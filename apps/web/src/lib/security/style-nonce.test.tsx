import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { StyleNonce } from "./style-nonce";

type NonceGlobal = { __webpack_nonce__?: string };

afterEach(() => {
  delete (globalThis as NonceGlobal).__webpack_nonce__;
});

describe("StyleNonce", () => {
  it("hands the document's first nonce to style-injecting libraries", () => {
    const view = render(<StyleNonce nonce="first" />);
    view.rerender(<StyleNonce nonce="second" />);
    expect((globalThis as NonceGlobal).__webpack_nonce__).toBe("first");
  });

  it("leaves the global alone without a nonce", () => {
    render(<StyleNonce />);
    expect((globalThis as NonceGlobal).__webpack_nonce__).toBeUndefined();
  });
});
// Unit tests of StyleNonce: the first nonce is kept, and nothing is set without one.
