import { dataSource } from "@/lib/config/app-config";

import * as localQueue from "./sync-queue-service.local";
import * as mockQueue from "./sync-queue-service.mock";
import * as localSync from "./sync-service.local";
import * as mockSync from "./sync-service.mock";

const live = dataSource === "http";

export const syncService: typeof mockSync = live ? localSync : mockSync;

export const queueService: typeof mockQueue = live ? localQueue : mockQueue;
// Picks the sync services for the build's data source: the engine on the encrypted store in live mode, fixtures in mock mode.
