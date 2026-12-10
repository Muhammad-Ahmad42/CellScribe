import { createStore, type StoreApi } from "zustand";

import type { AppError } from "@/lib/errors";
import { asAppError } from "@/lib/errors";
import { createResourceStore, type ResourceStore } from "@/lib/store";

import { JOBS_PAGE_SIZE } from "../lib/jobs-query";
import type { QueueJob, QueueJobPage } from "../schemas/job-schema";
import { jobsService } from "../services";
import type { JobFilters } from "../services/jobs-service";

export interface JobList {
  items: QueueJob[];
  nextCursor: string | null;
}

export interface MoreState {
  status: "idle" | "loading" | "error";
  error: AppError | null;
  wanted: number;
}

export type JobListStore = ResourceStore<JobList>;
export type MoreStore = StoreApi<MoreState>;

export const jobListKey = (workspaceId: string, filters: JobFilters) =>
  ["email-agent.jobs", workspaceId, filters.state ?? "all"].join(":");

export function createMoreStore(wanted = JOBS_PAGE_SIZE): MoreStore {
  return createStore<MoreState>()(() => ({
    status: "idle",
    error: null,
    wanted,
  }));
}

async function readItems(
  workspaceId: string,
  filters: JobFilters,
  wanted: number,
): Promise<JobList> {
  const read = (cursor?: string) =>
    jobsService.listJobs(workspaceId, { ...filters, cursor });
  let page = await read();
  const items = [...page.data];
  while (page.next_cursor && page.data.length && items.length < wanted) {
    page = await read(page.next_cursor);
    items.push(...page.data);
  }
  return { items, nextCursor: page.next_cursor };
}

export function createJobListStore(
  workspaceId: string,
  filters: JobFilters,
  more: MoreStore,
): JobListStore {
  return createResourceStore<JobList>(
    async () => {
      const wanted = Math.max(JOBS_PAGE_SIZE, more.getState().wanted);
      return { data: await readItems(workspaceId, filters, wanted) };
    },
    {
      isEmpty: (list) => list.items.length === 0,
      invalidatedBy: jobsService.subscribe,
    },
  );
}

function join(store: JobListStore, more: MoreStore, page: QueueJobPage) {
  const { resource } = store.getState();
  if (!resource.data) return;
  const items = [...resource.data.items, ...page.data];
  const data = { items, nextCursor: page.next_cursor };
  store.setState({ resource: { ...resource, data } });
  more.setState({ wanted: items.length });
}

export async function showMoreJobs(
  store: JobListStore,
  more: MoreStore,
  workspaceId: string,
  filters: JobFilters,
) {
  const before = store.getState().resource;
  const cursor = before.data?.nextCursor;
  if (!before.data || !cursor || more.getState().status === "loading") return;
  more.setState({ status: "loading", error: null });
  try {
    const page = await jobsService.listJobs(workspaceId, {
      ...filters,
      cursor,
    });
    if (store.getState().resource.loadedAt === before.loadedAt) {
      join(store, more, page);
    } else {
      more.setState({ wanted: before.data.items.length + JOBS_PAGE_SIZE });
      await store.getState().refresh();
    }
    more.setState({ status: "idle" });
  } catch (failure) {
    more.setState({ status: "error", error: asAppError(failure) });
  }
}
// The jobs list store of one state filter (F4 §6): its first pages, the next page joined at the foot, and a refresh that keeps the rows.
