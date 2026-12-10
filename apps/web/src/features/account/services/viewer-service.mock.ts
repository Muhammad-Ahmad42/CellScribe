import { accountCall } from "@/features/account/mocks/account-call";
import { mockViewer } from "@/features/account/mocks/mock-credentials";
import { setMockViewer } from "@/lib/session/mocks/mock-viewer";

import type { ViewerService } from "./viewer-service";

export const viewerService: ViewerService = {
  current: () => Promise.resolve(mockViewer()),
  beginSignIn: async (email) => setMockViewer(email),
  startSignIn: () => accountCall(() => undefined),
};
// The mock viewer service (A2 §6): who is signed in; A1's mock does not say, so a begun sign-in names the invited address.
