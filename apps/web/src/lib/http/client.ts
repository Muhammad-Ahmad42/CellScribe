import axios, { isAxiosError } from "axios";

import { signalFailure } from "@/lib/errors/failure-signals";
import { withBlobProblem } from "@/lib/http/blob-problem";
import { toAppError } from "@/lib/http/to-app-error";

export const REQUEST_TIMEOUT_MS = 15000;
export const REQUEST_MARK = "X-CellScribe-Request";

export const http = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: "application/json", [REQUEST_MARK]: "1" },
  transitional: { clarifyTimeoutError: true },
});

function contextOf(error: unknown) {
  const config = isAxiosError(error) ? error.config : undefined;
  return {
    url: config?.url ?? null,
    method: config?.method ?? null,
    source: null,
  };
}

export async function rejectAsAppError(error: unknown): Promise<never> {
  const read = await withBlobProblem(error);
  const failure = toAppError(read);
  signalFailure(failure, contextOf(read));
  return Promise.reject(failure);
}

http.interceptors.response.use(undefined, rejectAsAppError);
// The only Axios instance: same-origin /api, cookies, a time-out and a request mark; its interceptor makes every failure an AppError.
