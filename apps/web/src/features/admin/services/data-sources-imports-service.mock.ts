import { runMock } from "@/lib/mock";
import { scenarioFor } from "@/lib/mock/controls";

import { SOURCES_SOURCE } from "../mocks/data-sources-access";
import {
  droppedConnection,
  dropsNow,
  importMockFile,
  mockImportPage,
  mockRejectPage,
  siteAnswers,
} from "../mocks/data-sources-import-mock-state";
import { topologyImportsFixtures } from "../mocks/data-sources-imports.fixtures";
import type {
  DataSourcesImportsService,
  SiteUploadOptions,
} from "./data-sources-imports-service";

export const SITE_TICK_MS = 250;
const SLOW_TICK_MS = 1000;
let jobs = 2400;

function wait(milliseconds: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(droppedConnection());
    const timer = setTimeout(resolve, milliseconds);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(droppedConnection());
    });
  });
}

async function playProgress(options: SiteUploadOptions) {
  const slow = scenarioFor(SOURCES_SOURCE) === "slow";
  const steps = topologyImportsFixtures.progressScript;
  for (const [step, percent] of steps.entries()) {
    await wait(slow ? SLOW_TICK_MS : SITE_TICK_MS, options.signal);
    if (dropsNow(step)) throw droppedConnection();
    options.onProgress?.(percent);
  }
}

async function send(
  workspaceId: string,
  file: File,
  options: SiteUploadOptions,
) {
  await playProgress(options);
  const body = { name: file.name, size: file.size };
  return siteAnswers.run(options.idempotencyKey, body, () => {
    jobs += 1;
    const made = importMockFile(workspaceId, file);
    return { import: made, job: { id: String(jobs) } };
  });
}

export const dataSourcesImportsService: DataSourcesImportsService = {
  latest: (workspaceId) =>
    runMock(SOURCES_SOURCE, () => mockImportPage(workspaceId)),
  upload: (workspaceId, file, options) => send(workspaceId, file, options),
  rejects: (_workspaceId, importId, cursor) =>
    runMock(SOURCES_SOURCE, () => mockRejectPage(importId, cursor)),
};
// The mock site list service: the held import under the admin scenario, an upload that plays its progress, and paged rejected rows.
