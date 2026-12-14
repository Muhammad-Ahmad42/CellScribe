import { create, type AxiosError, type AxiosInstance } from "axios";

import { appVersion } from "@/lib/config/app-config";

import { OFFLINE_TYPE, ProblemError, problemSchema, type AppError } from "./problem";

type Connection = {
  baseUrl: () => string | null;
  deviceToken: () => string | null;
  onProblem: (problem: AppError) => void;
};

let connection: Connection = { baseUrl: () => null, deviceToken: () => null, onProblem: () => undefined };

export function configureHttp(next: Connection): void {
  connection = next;
}

function toProblem(error: AxiosError): AppError {
  if (!error.response) return { type: OFFLINE_TYPE, title: "No connection", status: 0 };
  const parsed = problemSchema.safeParse(error.response.data);
  return parsed.success ? parsed.data : { type: "/problems/unknown", title: error.message, status: error.response.status };
}

function createClient(): AxiosInstance {
  const client = create({ timeout: 20000 });
  client.interceptors.request.use((request) => {
    request.baseURL = request.baseURL ?? connection.baseUrl() ?? undefined;
    request.headers.set("X-App-Version", appVersion);
    const token = connection.deviceToken();
    if (token && !request.headers.has("Authorization")) request.headers.set("Authorization", `Bearer ${token}`);
    return request;
  });
  client.interceptors.response.use(undefined, (error: AxiosError) => {
    const problem = toProblem(error);
    connection.onProblem(problem);
    return Promise.reject(new ProblemError(problem));
  });
  return client;
}

export const http = createClient();
// The one Axios instance: the server address, the app version and the device token on every call, problems as ProblemError.
