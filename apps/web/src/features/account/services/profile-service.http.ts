import { appError } from "@/lib/errors";
import { http, versionOf, writeHeaders } from "@/lib/http";

import { passwordStartHref } from "../lib/password-href";
import { profileUserSchema } from "../schemas/profile-schema";
import type { ProfileService } from "./profile-service";

const PATH = "/v1/me";

function parse(data: unknown, user: unknown) {
  const parsed = profileUserSchema.safeParse(user);
  if (parsed.success) return parsed.data;
  throw appError("defect", {
    title: `The ${data === user ? "PATCH" : "GET"} /v1/me answer broke the contract.`,
  });
}

const userOf = (data: unknown) =>
  typeof data === "object" && data !== null && "user" in data
    ? data.user
    : undefined;

export const profileService: ProfileService = {
  async getProfile(options) {
    const response = await http.get<unknown>(PATH, {
      signal: options?.signal,
    });
    const user = parse(response.data, userOf(response.data));
    return { user, version: versionOf(response) };
  },
  async updateProfile(body, options) {
    const response = await http.patch<unknown>(PATH, body, {
      headers: writeHeaders(options),
    });
    const user = parse(response.data, response.data);
    return { user, version: versionOf(response) };
  },
  startPasswordChange: (returnTo) =>
    Promise.resolve(passwordStartHref(returnTo)),
};
// The live profile service: GET and PATCH /v1/me through lib/http with the ETag; the password page opens through the web tier's route.
