import type { AppError } from "@/lib/errors/app-error";

export type LoadStatus = "idle" | "loading" | "ready" | "empty" | "error";

export interface StaleMark {
  lastArrivedAt: string;
  expectedBy: string | null;
}

export interface PartialMark {
  missing: string[];
}

export interface Resource<T> {
  status: LoadStatus;
  data: T | null;
  error: AppError | null;
  stale: StaleMark | null;
  partial: PartialMark | null;
  refreshing: boolean;
  version: string | null;
  loadedAt: number | null;
}

export function idleResource<T>(): Resource<T> {
  return {
    status: "idle",
    data: null,
    error: null,
    stale: null,
    partial: null,
    refreshing: false,
    version: null,
    loadedAt: null,
  };
}
// The status shape every store holds for one resource (06 §6.4): its load status, data, error, stale and partial marks, and version.
