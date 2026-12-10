import { appError } from "@/lib/errors";
import { http } from "@/lib/http";

import { meSchema } from "../schemas/me-schema";
import type {
  SessionService,
  SessionSnapshot,
  SessionTimes,
} from "./session-service";

export const EXPIRES_HEADER = "session-expires-at";
export const LIMIT_HEADER = "session-limit-at";

type Headers = Readonly<Record<string, unknown>>;

function instantOf(headers: Headers, name: string): number | null {
  const value = headers[name];
  const parsed = typeof value === "string" ? Date.parse(value) : Number.NaN;
  return Number.isNaN(parsed) ? null : parsed;
}

function timesOf(headers: Headers): SessionTimes {
  return {
    expiresAt: instantOf(headers, EXPIRES_HEADER),
    limitAt: instantOf(headers, LIMIT_HEADER),
  };
}

async function getMe(): Promise<SessionSnapshot> {
  const response = await http.get<unknown>("/v1/me");
  const parsed = meSchema.safeParse(response.data);
  if (!parsed.success) {
    throw appError("defect", {
      title: "The /v1/me answer broke the contract.",
    });
  }
  return { me: parsed.data, ...timesOf(response.headers) };
}

export const sessionService: SessionService = {
  getMe,
  async markActive() {
    const response = await http.post<unknown>("/session/active");
    return timesOf(response.headers);
  },
  async signOut() {
    await http.post<unknown>("/session/sign-out");
  },
};
// The live session service: GET /v1/me through lib/http, parsed with Zod; the end times from the session handler's headers (06 Q7).
