import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

configure({ asyncUtilTimeout: 8000 });

if (typeof Element !== "undefined") {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => undefined;
  Element.prototype.scrollIntoView ??= () => undefined;
}

afterEach(() => {
  cleanup();
  if (typeof window !== "undefined") window.sessionStorage.clear();
});
// Test setup: matchers, room to wait on a loaded machine, the pointer and scroll methods jsdom lacks, and a clean document after each test.
