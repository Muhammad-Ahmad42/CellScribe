import { dataSource } from "@/lib/config/app-config";
import * as phone from "@/lib/device/services/phone-service.mock";
import { preferencesService as preferences } from "@/lib/preferences/services";

import * as clock from "./clock.mock";
import * as httpDetails from "./device-details-service.http";
import * as mockDetails from "./device-details-service.mock";
import * as licences from "./licences-service.mock";
import * as notifications from "./notification-service.mock";

const live = dataSource === "http";

export const settingsServices = {
  details: live ? httpDetails : mockDetails,
  notifications,
  preferences,
  licences,
  phone,
  clock,
};
// Picks K9's services for the build's data source; the phone-backed ones stay on mock data until 7.2.
