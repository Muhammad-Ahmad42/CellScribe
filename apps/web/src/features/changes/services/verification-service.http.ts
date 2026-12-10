import { http, pathSegment, writeHeaders } from "@/lib/http";

import type {
  Verification,
  VerificationRerunAccepted,
} from "../lib/verification-types";
import {
  rerunAcceptedSchema,
  verificationSchema,
} from "../schemas/verification-schema";
import { changesPath, parsedAnswer } from "./verification-request.http";
import type { VerificationService } from "./verification-service";

const verificationPath = (workspaceId: string, id: string, rest = "") =>
  changesPath(workspaceId, `/verifications/${pathSegment(id)}${rest}`);

export const verificationService: VerificationService = {
  async getVerification(workspaceId, verificationId) {
    const response = await http.get<unknown>(
      verificationPath(workspaceId, verificationId),
    );
    return parsedAnswer<Verification>(
      verificationSchema,
      response.data,
      "verification",
    );
  },
  async accept(workspaceId, verificationId, options) {
    const response = await http.post<unknown>(
      verificationPath(workspaceId, verificationId, "/acceptance"),
      null,
      { headers: writeHeaders(options) },
    );
    return parsedAnswer<Verification>(
      verificationSchema,
      response.data,
      "acceptance",
    );
  },
  async rerun(workspaceId, changeId, options) {
    const path = changesPath(
      workspaceId,
      `/changes/${pathSegment(changeId)}/verifications`,
    );
    const response = await http.post<unknown>(path, null, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    return parsedAnswer<VerificationRerunAccepted>(
      rerunAcceptedSchema,
      response.data,
      "comparison",
    );
  },
};
// The live verdict service (D10 §6, §7): GET a verification, POST its acceptance with If-Match, POST a rerun that answers 202.
