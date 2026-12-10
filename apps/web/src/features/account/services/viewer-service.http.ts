import { asAppError } from "@/lib/errors";
import { sessionService } from "@/lib/session/services/session-service.http";

import type { Viewer, ViewerService } from "./viewer-service";

async function current(): Promise<Viewer | null> {
  try {
    const { me } = await sessionService.getMe();
    return { email: me.user.email, verified: true };
  } catch (failure) {
    const error = asAppError(failure);
    if (error.kind === "session") return null;
    throw error;
  }
}

export const viewerService: ViewerService = {
  current,
  beginSignIn: () => Promise.resolve(),
  startSignIn: () => Promise.resolve(),
};
// The live viewer service: the signed-in address from /v1/me (none on a 401).
