import type { InternalAxiosRequestConfig } from "axios";

import { appVersion } from "@/lib/config/app-config";

import { configureHttp, http } from "./client";
import { ProblemError, type AppError } from "./problem";

const seen: InternalAxiosRequestConfig[] = [];
const problems: AppError[] = [];

function answer(status: number, data: unknown) {
  return async (request: InternalAxiosRequestConfig) => {
    seen.push(request);
    const response = {
      data,
      status,
      statusText: "",
      headers: {},
      config: request,
    };
    if (status < 400) return response;
    throw Object.assign(new Error("refused"), {
      isAxiosError: true,
      response,
      config: request,
    });
  };
}

beforeEach(() => {
  seen.length = 0;
  problems.length = 0;
  configureHttp({
    baseUrl: () => "https://api.example.com",
    deviceToken: () => "device-token",
    onProblem: (problem) => problems.push(problem),
  });
});

describe("K1 · the http client on device calls", () => {
  it("sends X-App-Version and the device bearer at the server's address", async () => {
    await http.get("/v1/devices/me", { adapter: answer(200, {}) });
    expect(seen[0]?.baseURL).toBe("https://api.example.com");
    expect(seen[0]?.headers.get("X-App-Version")).toBe(appVersion);
    expect(seen[0]?.headers.get("Authorization")).toBe("Bearer device-token");
  });

  it("keeps the Keycloak bearer on enrolment", async () => {
    const headers = { Authorization: "Bearer keycloak" };
    await http.post("/v1/devices", {}, { headers, adapter: answer(201, {}) });
    expect(seen[0]?.headers.get("Authorization")).toBe("Bearer keycloak");
  });

  it("hands a problem to the session, which decides the wipe", async () => {
    const revoked = {
      type: "/problems/device-revoked",
      title: "Removed",
      status: 401,
    };
    const call = http.get("/v1/devices/me", { adapter: answer(401, revoked) });
    await expect(call).rejects.toBeInstanceOf(ProblemError);
    expect(problems[0]?.type).toBe("/problems/device-revoked");
  });
});
// Tests for the shared http client: X-App-Version and the device bearer on device calls, the Keycloak bearer kept, problems raised.
