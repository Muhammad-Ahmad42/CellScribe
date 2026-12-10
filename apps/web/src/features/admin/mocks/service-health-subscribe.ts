import {
  scenarioFor,
  subscribeMockControls,
  variantFor,
} from "@/lib/mock/controls";

const SOURCE = "admin";

const snapshot = () => `${scenarioFor(SOURCE)}|${variantFor(SOURCE) ?? ""}`;

export function subscribeAdminMock(listener: () => void) {
  let last = snapshot();
  return subscribeMockControls(() => {
    const next = snapshot();
    if (next === last) return;
    last = next;
    listener();
  });
}
// Mock only: tells J21's stores to read again when the toolbar changes the admin scenario or variant.
