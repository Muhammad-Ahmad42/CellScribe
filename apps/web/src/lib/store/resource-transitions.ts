import type { AppError } from "@/lib/errors/app-error";
import type { PartialMark, Resource, StaleMark } from "@/lib/store/resource";

export interface Fetched<T> {
  data: T;
  version?: string | null;
  stale?: StaleMark | null;
  partial?: PartialMark | null;
}

export function holdsData<T>(resource: Resource<T>): boolean {
  return resource.status === "ready" || resource.status === "empty";
}

export function startedResource<T>(resource: Resource<T>): Resource<T> {
  if (holdsData(resource)) return { ...resource, refreshing: true };
  return { ...resource, status: "loading", error: null, refreshing: false };
}

export function settledResource<T>(
  fetched: Fetched<T>,
  empty: boolean,
  loadedAt: number,
): Resource<T> {
  return {
    status: empty ? "empty" : "ready",
    data: fetched.data,
    error: null,
    stale: fetched.stale ?? null,
    partial: fetched.partial ?? null,
    refreshing: false,
    version: fetched.version ?? null,
    loadedAt,
  };
}

export function failedResource<T>(
  resource: Resource<T>,
  error: AppError,
): Resource<T> {
  if (holdsData(resource)) return { ...resource, error, refreshing: false };
  return {
    ...resource,
    status: "error",
    data: null,
    error,
    refreshing: false,
  };
}

export function defaultIsEmpty(data: unknown): boolean {
  return Array.isArray(data) && data.length === 0;
}
// The pure steps of a resource's life (06 §6.4): started, settled as ready or empty, failed with its data kept on a refresh.
