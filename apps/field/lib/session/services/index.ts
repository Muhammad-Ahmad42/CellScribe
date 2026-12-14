import { dataSource } from "@/lib/config/app-config";

import * as httpSession from "./device-session-service.http";
import * as mockSession from "./device-session-service.mock";
import * as mockVault from "./vault.mock";
import * as secureVault from "./vault.secure";

const live = dataSource === "http";

export const deviceSessionService = live ? httpSession : mockSession;

export const vault = live ? secureVault : mockVault;
// Picks the device session service and the vault for the build's data source: live data keeps its secrets in SecureStore.
