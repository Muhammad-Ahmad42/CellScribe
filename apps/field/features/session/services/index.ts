import { isDemoData } from "@/lib/config/app-config";

import * as contextMock from "./context-service.mock";
import * as contextLocal from "./local-db.context";
import * as locationDevice from "./location.device";
import * as locationMock from "./location.mock";
import * as resultLocal from "./result-record.local";
import * as resultMock from "./result-record.mock";
import * as sessionLocal from "./session-record.local";
import * as sessionMock from "./session-record.mock";
import { followDeviceSession } from "./speed-test-pass";
import * as speedTestDevice from "./speedtest.device";
import * as speedTestMock from "./speedtest.mock";
import * as telephonyDevice from "./telephony.device";
import * as telephonyMock from "./telephony.mock";
import { deviceModules } from "./telephony.source";
import * as variantMock from "./variant.mock";

export const contextService: Pick<typeof contextMock, "readContext"> =
  isDemoData ? contextMock : contextLocal;
export const sessionRecords: typeof sessionMock = isDemoData
  ? sessionMock
  : sessionLocal;
export const resultRecords: Pick<
  typeof resultMock,
  | "readResults"
  | "saveResult"
  | "readRun"
  | "readSessionResult"
  | "saveSession"
  | "followSync"
> = isDemoData ? resultMock : resultLocal;
export const variants = variantMock;

export const telephony: Pick<
  typeof telephonyMock,
  "radioAvailable" | "subscribeRadio"
> = deviceModules ? telephonyDevice : telephonyMock;

export const location: typeof locationMock = isDemoData
  ? locationMock
  : locationDevice;

export const speedTest: Pick<typeof speedTestMock, "runSpeedTest"> =
  deviceModules ? speedTestDevice : speedTestMock;

if (deviceModules) followDeviceSession();
// The session feature's services: the phone's modules and the local store, on mock data or on the device and its encrypted store.
