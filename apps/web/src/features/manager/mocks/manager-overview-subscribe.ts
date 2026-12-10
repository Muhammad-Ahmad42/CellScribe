import {
  scenarioFor,
  subscribeMockControls,
  variantFor,
} from "@/lib/mock/controls";

export const MANAGER_SOURCE = "managerPages";

const snapshot = () =>
  `${scenarioFor(MANAGER_SOURCE)}|${variantFor(MANAGER_SOURCE) ?? ""}`;

export function subscribeManagerMock(listener: () => void) {
  let last = snapshot();
  return subscribeMockControls(() => {
    const next = snapshot();
    if (next === last) return;
    last = next;
    listener();
  });
}
// Mock only: tells H1's store to read again when the toolbar changes the manager scenario or variant.
