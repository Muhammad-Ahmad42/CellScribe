import { isDemoData } from "@/lib/config/app-config";

import * as contextMock from "./context-service.mock";
import * as locationDevice from "./location.device";
import * as locationMock from "./location.mock";
import * as resultMock from "./result-record.mock";
import * as sessionMock from "./session-record.mock";
import * as speedTestDevice from "./speedtest.device";
import * as speedTestMock from "./speedtest.mock";
import * as telephonyDevice from "./telephony.device";
import * as telephonyMock from "./telephony.mock";
import * as variantMock from "./variant.mock";

export const contextService = { readContext: contextMock.readContext };
export const sessionRecords = sessionMock;
export const resultRecords = resultMock;
export const variants = variantMock;

export const telephony: Pick<
  typeof telephonyMock,
  "radioAvailable" | "subscribeRadio"
> = isDemoData ? telephonyMock : telephonyDevice;

export const location: typeof locationMock = isDemoData
  ? locationMock
  : locationDevice;

export const speedTest: Pick<typeof speedTestMock, "runSpeedTest"> = isDemoData
  ? speedTestMock
  : speedTestDevice;
// The session feature's services: the phone's modules on mock data or on the device, and the local store's mock rows.
