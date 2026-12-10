import {
  type AxiosAdapter,
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";

import { http } from "@/lib/http/client";

export interface FakeReply {
  status: number;
  data?: unknown;
  headers?: Record<string, string>;
}

export type FakeOutcome = FakeReply | "timeout" | "network";

export type FakeHandler = (
  request: InternalAxiosRequestConfig,
) => FakeOutcome | Promise<FakeOutcome>;

export interface FakeAdapter {
  requests: InternalAxiosRequestConfig[];
  restore(): void;
}

function transportFailure(
  outcome: "timeout" | "network",
  config: InternalAxiosRequestConfig,
) {
  return outcome === "timeout"
    ? new AxiosError("timeout exceeded", AxiosError.ETIMEDOUT, config)
    : new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);
}

function settle(reply: FakeReply, config: InternalAxiosRequestConfig) {
  const response: AxiosResponse = {
    data: reply.data ?? null,
    status: reply.status,
    statusText: String(reply.status),
    headers: new AxiosHeaders(reply.headers ?? {}),
    config,
  };
  if (config.validateStatus?.(reply.status) ?? reply.status < 300) {
    return response;
  }
  const code =
    reply.status >= 500
      ? AxiosError.ERR_BAD_RESPONSE
      : AxiosError.ERR_BAD_REQUEST;
  throw new AxiosError(`Status ${reply.status}`, code, config, null, response);
}

export function installFakeAdapter(handler: FakeHandler): FakeAdapter {
  const requests: InternalAxiosRequestConfig[] = [];
  const previous = http.defaults.adapter;
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config);
    const outcome = await handler(config);
    if (typeof outcome === "string") throw transportFailure(outcome, config);
    return settle(outcome, config);
  };
  http.defaults.adapter = adapter;
  return {
    requests,
    restore() {
      http.defaults.adapter = previous;
    },
  };
}
// Test helper for *.http.ts tests: answers the shared Axios instance from a handler, so the real interceptor runs with no network.
